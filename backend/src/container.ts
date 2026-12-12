import { Router } from 'express';
import type { Config } from './config';
import { logger } from './shared/logger';
import type { Db } from './shared/db';
import { EventBus } from './shared/eventBus';
import { UserRepository } from './modules/auth/user.repository';
import { AuthService } from './modules/auth/auth.service';
import { authRoutes } from './modules/auth/auth.routes';
import { BusinessRepository } from './modules/business/business.repository';
import { businessRoutes } from './modules/business/business.routes';
import { EmployeeService } from './modules/employee/employee.service';
import { CoachingRepository } from './modules/employee/coaching.repository';
import { employeeRoutes } from './modules/employee/employee.routes';
import { StaffInvites } from './modules/employee/staffInvite';
import { ReportingRepository } from './modules/reporting/reporting.repository';
import { ReportingService } from './modules/reporting/reporting.service';
import { reportingRoutes } from './modules/reporting/reporting.routes';
import { StaffSignIn } from './modules/auth/staffSignIn';
import { seedSampleData } from './seed/seed';
import { BedrockProvider } from './modules/ai/bedrock.provider';
import { MockProvider } from './modules/ai/mock.provider';
import type { LlmProvider } from './modules/ai/llm';
import { LocalStorage, S3Storage, type FileStorage } from './shared/storage';
import { PolicyRepository } from './modules/policy/policy.repository';
import { PolicyService } from './modules/policy/policy.service';
import { policyRoutes } from './modules/policy/policy.routes';
import { requireAuth } from './modules/auth/auth.middleware';
import { notFound } from './shared/errors';
import { ScenarioRepository } from './modules/scenario/scenario.repository';
import { ScenarioService } from './modules/scenario/scenario.service';
import { scenarioRoutes } from './modules/scenario/scenario.routes';
import { GeneratedScenarioSchema } from './modules/scenario/scenario.schema';
import { TrainingRepository } from './modules/training/training.repository';
import { TrainingService, type SpeechOutput } from './modules/training/training.service';
import { trainingRoutes, type AudioTurnHandler } from './modules/training/training.routes';
import { UrduRoleplayWorkflow } from './modules/training/urduRoleplay.workflow';
import { EnglishPracticeWorkflow } from './modules/training/englishPractice.workflow';
import { EvaluationRepository } from './modules/evaluation/evaluation.repository';
import { EvaluationService } from './modules/evaluation/evaluation.service';
import { PollyAdapter, TranscribeAdapter } from './modules/voice/speech.adapters';
import { VoiceService } from './modules/voice/voice.service';
import { voiceRoutes } from './modules/voice/voice.routes';
import { HelpService } from './modules/help/help.service';
import { helpRoutes } from './modules/help/help.routes';
import { OnboardingService } from './modules/auth/onboarding.service';

/**
 * Composition root: the only place that knows concrete classes.
 * Order: repositories → providers (adapters) → services → event wiring → routes.
 */
export function buildContainer(config: Config, db: Db) {
  const events = new EventBus();

  // Repositories
  const users = new UserRepository(db);
  const businesses = new BusinessRepository(db);
  const reportingRepo = new ReportingRepository(db);
  const policyRepo = new PolicyRepository(db);
  const scenarioRepo = new ScenarioRepository(db);
  const trainingRepo = new TrainingRepository(db);
  const evaluationRepo = new EvaluationRepository(db);

  // Providers (adapters) — chosen by config, everything else depends only on the interfaces
  const llm: LlmProvider =
    config.AI_PROVIDER === 'bedrock'
      ? new BedrockProvider({ region: config.AWS_REGION, modelId: config.BEDROCK_MODEL_ID, fastModelId: config.BEDROCK_FAST_MODEL_ID, embedModelId: config.BEDROCK_EMBED_MODEL_ID })
      : new MockProvider();
  const storage: FileStorage = config.STORAGE === 's3' ? new S3Storage(config.S3_UPLOADS_BUCKET, config.AWS_REGION) : new LocalStorage(config.LOCAL_STORAGE_DIR);

  // Services
  const authService = new AuthService(users);
  const coaching = new CoachingRepository(db);
  const employeeService = new EmployeeService(users, coaching);
  const reporting = new ReportingService(reportingRepo, users, storage);
  const policies = new PolicyService(policyRepo, llm, storage);
  const onboarding = new OnboardingService(businesses, users, employeeService, policies, storage);
  const scenarios = new ScenarioService(scenarioRepo, policies, businesses, llm);
  const evaluations = new EvaluationService(evaluationRepo, trainingRepo, scenarioRepo, businesses, users, policies, llm, events);
  const workflowDeps = { repo: trainingRepo, policies, llm, events };
  const workflows = { urdu_roleplay: new UrduRoleplayWorkflow(workflowDeps), english_practice: new EnglishPracticeWorkflow(workflowDeps) };
  // Voice: AWS Transcribe + Polly, or (VOICE_PROVIDER=browser) the browser's Web Speech API does both directions.
  const voice =
    config.VOICE_PROVIDER === 'aws'
      ? new VoiceService(
          new TranscribeAdapter(config.AWS_REGION, { ur: config.TRANSCRIBE_UR_LANG, en: config.TRANSCRIBE_EN_LANG }),
          new PollyAdapter(config.AWS_REGION, { ur: config.POLLY_URDU_VOICE, en: config.POLLY_EN_VOICE }, storage),
          llm,
        )
      : null;
  const speech: SpeechOutput = voice ?? { speak: async () => null };
  const stt: AudioTurnHandler | null = voice;
  const training = new TrainingService(trainingRepo, scenarioRepo, businesses, users, evaluations, workflows, speech, storage);
  const help = new HelpService(policies, llm);

  // Observer wiring: finish → session.completed → evaluation → session.evaluated → reporting
  events.on('session.completed', (e) => evaluations.onSessionCompleted(e));
  events.on('session.evaluated', (e) => reporting.onSessionEvaluated(e));

  const publicRouter = Router();
  publicRouter.get('/config', (_req, res) => {
    res.json({ aiProvider: config.AI_PROVIDER, voiceProvider: config.VOICE_PROVIDER });
  });
  // Local-storage files (STORAGE=local). With S3 the browser gets presigned URLs instead.
  publicRouter.get(/^\/files\/(.+)$/, requireAuth, async (req, res) => {
    if (config.STORAGE !== 'local') throw notFound('File');
    const key = decodeURIComponent((req.params as unknown as string[])[0]);
    const buf = await storage.read(key).catch(() => {
      throw notFound('File');
    });
    const type = key.endsWith('.mp3')
      ? 'audio/mpeg'
      : key.endsWith('.webm')
        ? 'video/webm'
        : key.endsWith('.mp4')
          ? 'video/mp4'
          : key.endsWith('.png')
            ? 'image/png'
            : key.endsWith('.jpg') || key.endsWith('.jpeg')
              ? 'image/jpeg'
              : key.endsWith('.webp')
                ? 'image/webp'
                : key.endsWith('.pdf')
                  ? 'application/pdf'
                  : 'application/octet-stream';
    res.type(type).send(buf);
  });

  return {
    events,
    llm,
    policies,
    routers: [publicRouter, authRoutes(authService, users, onboarding, storage, new StaffSignIn(users, businesses)), businessRoutes(businesses, onboarding, storage), policyRoutes(policies), scenarioRoutes(scenarios), trainingRoutes(training, stt), voiceRoutes(voice), helpRoutes(help, users, businesses), employeeRoutes(employeeService, reporting, users, onboarding, new StaffInvites(users, businesses)), reportingRoutes(reporting)],
    seed: () =>
      seedSampleData({
        businesses,
        users,
        addPolicy: (businessId, title, text, isSample) => policies.addTyped(businessId, title, text, isSample),
        addApprovedScenario: (businessId, ownerId, s) => scenarios.addApproved(businessId, ownerId, GeneratedScenarioSchema.parse(s)),
      }),
    /**
     * Mock vectors and Titan vectors are not interchangeable.
     * After a fresh seed the current adapter already embedded the policy, so this is a no-op.
     * After switching AI_PROVIDER, the next boot re-embeds every policy once.
     */
    ensureEmbeddings: async (justSeeded: boolean) => {
      const fingerprint = llm.name === 'bedrock' ? `bedrock:${config.BEDROCK_EMBED_MODEL_ID}` : 'mock';
      const stored = await policyRepo.meta('embedding_fingerprint');
      if (justSeeded || stored === fingerprint) {
        if (stored !== fingerprint) await policyRepo.setMeta('embedding_fingerprint', fingerprint);
        return;
      }
      logger.info('Embedding adapter changed; re-embedding policies', { from: stored, to: fingerprint });
      await policies.reembedAll();
      await policyRepo.setMeta('embedding_fingerprint', fingerprint);
    },
  };
}
