import { notFound } from '../../shared/errors';
import { logger } from '../../shared/logger';
import type { LlmProvider } from '../ai/llm';
import { callJson } from '../ai/jsonCall';
import { scenarioGenerationSystem, scenarioGenerationUser } from '../ai/prompts/scenarioGeneration';
import type { BusinessRepository } from '../business/business.repository';
import type { PolicyChunk } from '../policy/policy.repository';
import type { PolicyService } from '../policy/policy.service';
import { ScenarioFactory, type ScenarioType } from './scenario.factory';
import type { ScenarioRepository, ScenarioStatus } from './scenario.repository';
import { GenerationResultSchema, type GeneratedScenario, type Persona } from './scenario.schema';

const norm = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}%]+/gu, ' ').trim();

export class ScenarioService {
  constructor(
    private repo: ScenarioRepository,
    private policies: PolicyService,
    private businesses: BusinessRepository,
    private llm: LlmProvider,
  ) {}

  /** One pending scenario from a real incident. The owner still has to approve it. */
  async fromIncident(businessId: string, incident: string) {
    const business = await this.businesses.findById(businessId);
    if (!business) throw notFound('Business');
    const policyChunks = await this.policies.search(businessId, incident, 4);
    const input = {
      businessName: business.name,
      industry: business.industry,
      city: business.city,
      policyChunks,
      incident,
      types: [{ type: 'customer_complaint', label: 'Customer complaint', personaHint: 'The customer in the incident the owner described.' }],
    };
    const result = await callJson(
      this.llm,
      {
        task: 'scenario_generation',
        system: scenarioGenerationSystem(input),
        messages: [{ role: 'user', text: scenarioGenerationUser(input) }],
        temperature: 0.2,
        maxTokens: 1200,
        tier: 'smart',
        meta: { types: ['customer_complaint'], policyChunks: policyChunks.map((c) => c.content), incident, businessName: business.name },
      },
      GenerationResultSchema,
    );
    const first = result.scenarios[0];
    if (!first) throw notFound('Scenario');
    const grounded = this.groundQuotes(first, policyChunks);
    const saved = await this.repo.insert(businessId, grounded.scenario, { policyRefs: grounded.policyRefs });
    logger.info('Incident turned into a scenario', { businessId, id: saved.id });
    return saved;
  }

  /** AI drafts scenarios. They are saved as 'pending_approval' — employees can't see them until the owner approves. */
  async generate(businessId: string, count: number, type?: string) {
    const business = await this.businesses.findById(businessId);
    if (!business) throw notFound('Business');
    const types: ScenarioType[] = type ? Array.from({ length: count }, () => ScenarioFactory.create(type)) : ScenarioFactory.defaultMix(count);

    // RAG: pull the policy sections each requested type needs, de-duplicated.
    const chunks = new Map<string, PolicyChunk>();
    for (const t of new Map(types.map((t) => [t.type, t])).values())
      for (const c of await this.policies.search(businessId, t.retrievalQuery, 3)) chunks.set(c.id, c);
    const policyChunks = [...chunks.values()];

    const input = {
      businessName: business.name,
      industry: business.industry,
      city: business.city,
      policyChunks,
      types: types.map((t) => ({ type: t.type, label: t.label, personaHint: t.personaHint })),
    };
    const result = await callJson(
      this.llm,
      {
        task: 'scenario_generation',
        system: scenarioGenerationSystem(input),
        messages: [{ role: 'user', text: scenarioGenerationUser(input) }],
        temperature: 0.2,
        maxTokens: 3000,
        tier: 'smart',
        meta: { types: input.types.map((t) => t.type), policyChunks: policyChunks.map((c) => c.content), businessName: business.name },
      },
      GenerationResultSchema,
    );

    const saved = [];
    for (const s of result.scenarios.slice(0, count)) {
      const grounded = this.groundQuotes(s, policyChunks);
      saved.push(await this.repo.insert(businessId, grounded.scenario, { policyRefs: grounded.policyRefs }));
    }
    logger.info('Scenarios generated', { businessId, count: saved.length });
    return saved;
  }

  /** Keep only quotes that really appear in the retrieved policy; link the scenario to those policies. */
  private groundQuotes(s: GeneratedScenario, chunks: PolicyChunk[]) {
    const refs = new Set<string>();
    const kept = s.policy_quotes.filter((q) => {
      const hit = chunks.find((c) => norm(c.content).includes(norm(q)));
      if (hit) refs.add(hit.policy_id);
      else logger.warn('Dropped invented policy quote', { quote: q.slice(0, 80) });
      return !!hit;
    });
    if (!refs.size) chunks.forEach((c) => refs.add(c.policy_id));
    return { scenario: { ...s, policy_quotes: kept }, policyRefs: [...refs] };
  }

  list(businessId: string, status?: ScenarioStatus) {
    return this.repo.list(businessId, status);
  }

  async edit(businessId: string, id: string, patch: { title?: string; situation_ur?: string; situation_roman?: string; persona?: Persona; expected_behaviour?: string[] }) {
    const s = await this.repo.update(businessId, id, patch);
    if (!s) throw notFound('Scenario');
    return s;
  }

  /** Human-in-the-loop: only an owner action moves a scenario to approved/rejected. */
  async setStatus(businessId: string, id: string, status: 'approved' | 'rejected', ownerId: string) {
    const s = await this.repo.setStatus(businessId, id, status, ownerId);
    if (!s) throw notFound('Scenario');
    logger.info(`Scenario ${status}`, { id, ownerId });
    return s;
  }

  /** Seed helper: sample scenarios that the (sample) owner has already approved. */
  addApproved(businessId: string, ownerId: string, s: GeneratedScenario) {
    return this.repo.insert(businessId, s, { policyRefs: [], status: 'approved', approvedBy: ownerId, isSample: true });
  }

  async getApproved(businessId: string, id: string) {
    const s = await this.repo.get(businessId, id);
    if (!s || s.status !== 'approved') throw notFound('Scenario');
    return s;
  }
}
