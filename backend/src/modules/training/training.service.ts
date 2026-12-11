import { badRequest, notFound } from '../../shared/errors';
import type { FileStorage } from '../../shared/storage';
import { storeClip } from '../media/store';
import type { Language, UserRepository } from '../auth/user.repository';
import type { BusinessRepository } from '../business/business.repository';
import type { EvaluationService } from '../evaluation/evaluation.service';
import type { ScenarioRepository, ScenarioRow } from '../scenario/scenario.repository';
import { ScenarioFactory } from '../scenario/scenario.factory';
import { isSpoken, type InputMode, type SessionMode, type TrainingRepository } from './training.repository';
import type { TrainingWorkflow } from './training.workflow';

/** Optional voice output: turns AI text into a playable URL (Polly). Null when voice is off / browser TTS. */
export interface SpeechOutput {
  speak(text: string, lang: 'ur' | 'en'): Promise<string | null>;
}

export class TrainingService {
  constructor(
    private repo: TrainingRepository,
    private scenarios: ScenarioRepository,
    private businesses: BusinessRepository,
    private users: UserRepository,
    private evaluations: EvaluationService,
    private workflows: Record<SessionMode, TrainingWorkflow>,
    private speech: SpeechOutput,
    private storage: FileStorage | null,
  ) {}

  /** Employees only ever see approved scenarios. */
  listApproved(businessId: string) {
    return this.scenarios.list(businessId, 'approved');
  }

  /** Same list, one row per title, with this person's score and video flag. */
  listForPractice(businessId: string, employeeId: string) {
    return this.scenarios.listForPractice(businessId, employeeId);
  }

  private async load(employeeId: string, sessionId: string) {
    const employee = await this.users.findById(employeeId);
    const session = await this.repo.getForEmployee(sessionId, employeeId);
    if (!employee || !session) throw notFound('Practice session');
    const business = (await this.businesses.findById(employee.business_id))!;
    const scenario = (await this.scenarios.get(business.id, session.scenario_id))!;
    return { employee, session, business, scenario };
  }

  private async pickScenario(businessId: string, mode: SessionMode, scenarioId?: string): Promise<ScenarioRow> {
    const approved = await this.scenarios.list(businessId, 'approved');
    const s = scenarioId ? approved.find((x) => x.id === scenarioId) : approved.find((x) => ScenarioFactory.create(x.type).mode === mode);
    if (!s) throw notFound(scenarioId ? 'Approved scenario' : 'Approved English scenario');
    if (ScenarioFactory.create(s.type).mode !== mode) throw badRequest(mode === 'english_practice' ? 'That is not an English practice scenario' : 'Use English practice for this scenario');
    return s;
  }

  private voiceLang(mode: SessionMode): 'ur' | 'en' {
    return mode === 'english_practice' ? 'en' : 'ur';
  }

  async start(employeeId: string, mode: SessionMode, inputMode: InputMode, scenarioId?: string) {
    const employee = await this.users.findById(employeeId);
    if (!employee) throw notFound('Employee');
    const business = (await this.businesses.findById(employee.business_id))!;
    const scenario = await this.pickScenario(business.id, mode, scenarioId);
    const { session, opening } = await this.workflows[mode].start({ scenario, business, employee, inputMode });
    const audioUrl = isSpoken(inputMode) ? await this.speech.speak(opening.speak_text || opening.display_text, this.voiceLang(mode)) : null;
    return { session, scenario, messages: [opening], audioUrl };
  }

  async state(employeeId: string, sessionId: string) {
    const { session, scenario } = await this.load(employeeId, sessionId);
    const video_url = session.video_key && this.storage ? await this.storage.url(session.video_key) : null;
    return { session: { ...session, video_url }, scenario, messages: await this.repo.messages(session.id), evaluation: await this.evaluations.get(session.id) };
  }

  async attachVideo(employeeId: string, sessionId: string, file: { buffer: Buffer; mimetype: string; size: number }) {
    const { session, business } = await this.load(employeeId, sessionId);
    if (!this.storage) throw badRequest('Video storage is not configured');
    const key = await storeClip(this.storage, `practice/${business.id}/${session.id}`, file);
    await this.repo.setVideoKey(session.id, key);
    return { videoUrl: await this.storage.url(key) };
  }

  async turn(employeeId: string, sessionId: string, text: string, opts: { transcriptRaw?: string | null; voice?: boolean } = {}) {
    const clean = text.trim();
    if (!clean) throw badRequest('Say or type something first');
    if (clean.length > 1000) throw badRequest('Please keep each reply under 1000 characters');
    const ctx = await this.load(employeeId, sessionId);
    if (opts.voice && ctx.session.input_mode === 'text') {
      await this.repo.setInputMode(ctx.session.id, 'voice');
      ctx.session.input_mode = 'voice';
    }
    const r = await this.workflows[ctx.session.mode].handleTurn(ctx, clean, opts.transcriptRaw);
    const audioUrl = opts.voice || ctx.session.input_mode === 'video' ? await this.speech.speak(r.aiReply.speak_text || r.aiReply.display_text, this.voiceLang(ctx.session.mode)) : null;
    return { employeeTranscript: clean, employeeMessage: r.employeeMessage, aiReply: { display_text: r.aiReply.display_text, speak_text: r.aiReply.speak_text }, aiMessage: r.aiMessage, audioUrl, done: r.done };
  }

  /** Finish → 'session.completed' → evaluation → 'session.evaluated' → reporting. Returns the scored result. */
  async finish(employeeId: string, sessionId: string) {
    const ctx = await this.load(employeeId, sessionId);
    await this.workflows[ctx.session.mode].finish(ctx.session, ctx.business.id);
    return this.state(employeeId, sessionId);
  }

  async setLanguage(employeeId: string, sessionId: string, language: Language) {
    const { session } = await this.load(employeeId, sessionId);
    if (session.mode === 'english_practice') throw badRequest('English practice is always in English');
    await this.repo.setLanguage(session.id, language);
    await this.users.setLanguage(employeeId, language);
  }
}
