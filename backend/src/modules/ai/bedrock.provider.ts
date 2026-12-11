import {
  BedrockRuntimeClient,
  ConverseCommand,
  InvokeModelCommand,
  type ContentBlock,
  type Message,
  type SystemContentBlock,
} from '@aws-sdk/client-bedrock-runtime';
import { AppError } from '../../shared/errors';
import { logger } from '../../shared/logger';
import { EMBEDDING_DIMS, type ChatRequest, type LlmProvider } from './llm';

export interface BedrockOptions {
  region: string;
  modelId: string;
  fastModelId?: string;
  embedModelId: string;
}

/**
 * Amazon Bedrock adapter.
 * - Chat: Converse API (one request shape for Claude, Nova, …). maxTokens always set explicitly.
 * - Embeddings: Titan Text Embeddings V2 via InvokeModel, 1024 dims, normalized (cosine-ready).
 * Credentials come from the default chain (EC2 instance role / App Runner role / local profile) — never from code.
 */
export class BedrockProvider implements LlmProvider {
  readonly name = 'bedrock';
  private client: BedrockRuntimeClient;

  constructor(private opts: BedrockOptions) {
    if (!opts.modelId) throw new Error('BEDROCK_MODEL_ID is required when AI_PROVIDER=bedrock');
    this.client = new BedrockRuntimeClient({ region: opts.region, maxAttempts: 5, retryMode: 'adaptive' });
  }

  private supportsCachePoint(modelId: string) {
    return /anthropic|nova/.test(modelId);
  }

  async chat(req: ChatRequest): Promise<string> {
    const modelId = req.tier === 'fast' && this.opts.fastModelId ? this.opts.fastModelId : this.opts.modelId;
    const system: SystemContentBlock[] = [{ text: req.system }];
    // Cache the long, stable prefix (instructions + company policy). Ignored by Bedrock if under the model's minimum.
    if (this.supportsCachePoint(modelId)) system.push({ cachePoint: { type: 'default' } });
    if (req.systemTail) system.push({ text: req.systemTail });

    // Converse requires the first message to be from the user.
    const messages: Message[] = req.messages.map((m) => ({ role: m.role, content: [{ text: m.text } as ContentBlock] }));
    if (messages[0]?.role !== 'user') messages.unshift({ role: 'user', content: [{ text: '(start)' }] });

    const started = Date.now();
    try {
      const res = await this.client.send(
        new ConverseCommand({
          modelId,
          system,
          messages,
          inferenceConfig: { maxTokens: req.maxTokens, temperature: req.temperature },
        }),
      );
      const text = (res.output?.message?.content ?? []).map((b) => b.text ?? '').join('');
      logger.info('bedrock.converse', {
        task: req.task,
        modelId,
        ms: Date.now() - started,
        inTok: res.usage?.inputTokens,
        outTok: res.usage?.outputTokens,
        cacheRead: res.usage?.cacheReadInputTokens,
        stop: res.stopReason,
      });
      return text;
    } catch (err) {
      throw this.translate(err, modelId);
    }
  }

  async embed(text: string): Promise<number[]> {
    try {
      const res = await this.client.send(
        new InvokeModelCommand({
          modelId: this.opts.embedModelId,
          contentType: 'application/json',
          accept: 'application/json',
          body: JSON.stringify({ inputText: text.slice(0, 30_000), dimensions: EMBEDDING_DIMS, normalize: true }),
        }),
      );
      const body = JSON.parse(new TextDecoder().decode(res.body));
      return body.embedding as number[];
    } catch (err) {
      throw this.translate(err, this.opts.embedModelId);
    }
  }

  /** Turn the common Bedrock failures into messages that say what a human must do. */
  private translate(err: unknown, modelId: string): Error {
    const e = err as { name?: string; message?: string };
    const name = e?.name ?? 'Error';
    logger.error('bedrock.error', { name, modelId, message: e?.message });
    if (name === 'AccessDeniedException')
      return new AppError(503, 'ai_access_denied', `Bedrock access denied for ${modelId}. Check the IAM role allows bedrock:InvokeModel and that model access is enabled in the Bedrock console.`);
    if (name === 'ValidationException' && /on-demand throughput/i.test(e.message ?? ''))
      return new AppError(503, 'ai_model_id', `Model ${modelId} needs an inference profile ID (e.g. the "us." prefixed ID).`);
    if (name === 'ResourceNotFoundException') return new AppError(503, 'ai_model_missing', `Bedrock model ${modelId} was not found in this region.`);
    if (name === 'ThrottlingException') return new AppError(429, 'ai_busy', 'The AI is busy right now. Please try again in a few seconds.');
    if (name === 'CredentialsProviderError') return new AppError(503, 'aws_credentials', 'No AWS credentials found for Bedrock.');
    return new AppError(502, 'ai_error', 'The AI service failed. Please try again.');
  }
}
