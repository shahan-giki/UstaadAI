import { randomUUID } from 'node:crypto';
import { badRequest, notFound } from '../../shared/errors';
import type { FileStorage } from '../../shared/storage';
import { logger } from '../../shared/logger';
import type { LlmProvider } from '../ai/llm';
import { chunkPolicy } from './policy.chunker';
import type { PolicyChunk, PolicyRepository } from './policy.repository';

const MAX_POLICY_CHARS = 60_000;

export class PolicyService {
  constructor(
    private repo: PolicyRepository,
    private llm: LlmProvider,
    private storage: FileStorage,
  ) {}

  /** Store → chunk → embed every chunk → save vectors. */
  async addTyped(businessId: string, title: string, text: string, isSample = false) {
    const clean = text.trim();
    if (clean.length < 20) throw badRequest('Policy text is too short');
    if (clean.length > MAX_POLICY_CHARS) throw badRequest('Policy text is too long (max ~60,000 characters)');
    const policy = await this.repo.create({ businessId, title, source: 'typed', rawText: clean, isSample });
    const chunk_count = await this.ingest(policy.id, businessId, clean, false);
    return { ...policy, chunk_count };
  }

  async addUpload(businessId: string, title: string, file: { buffer: Buffer; mimetype: string; originalname: string }) {
    const text = (await extractText(file)).trim();
    if (text.length < 20) throw badRequest('Could not read any text from that file. Is it a scanned image? Try typing the policy instead.');
    const ext = file.originalname.toLowerCase().endsWith('.pdf') ? 'pdf' : 'txt';
    const key = `policies/${businessId}/${randomUUID()}.${ext}`;
    await this.storage.put(key, file.buffer, file.mimetype || 'application/octet-stream');
    const policy = await this.repo.create({ businessId, title, source: 'upload', s3Key: key, rawText: text.slice(0, MAX_POLICY_CHARS), isSample: false });
    const chunk_count = await this.ingest(policy.id, businessId, policy.raw_text, false);
    return { ...policy, chunk_count };
  }

  private async ingest(policyId: string, businessId: string, text: string, replace: boolean): Promise<number> {
    const pieces = chunkPolicy(text);
    const embedded = [];
    for (const content of pieces) embedded.push({ content, embedding: await this.llm.embed(content) });
    if (replace) await this.repo.replaceChunks(policyId, businessId, embedded);
    else await this.repo.addChunks(policyId, businessId, embedded);
    logger.info('Policy ingested', { policyId, chunks: pieces.length });
    return pieces.length;
  }

  list(businessId: string) {
    return this.repo.list(businessId);
  }

  async delete(businessId: string, id: string) {
    if (!(await this.repo.delete(businessId, id))) throw notFound('Policy');
  }

  /** Replace every policy's vectors with the current adapter. One-time cost when switching mock ↔ Bedrock. */
  async reembedAll(): Promise<number> {
    const policies = await this.repo.all();
    for (const policy of policies) await this.ingest(policy.id, policy.business_id, policy.raw_text, true);
    logger.info('Policies re-embedded', { count: policies.length, adapter: this.llm.name });
    return policies.length;
  }

  /** RAG retrieval: embed the query and return the k nearest policy chunks for this business. */
  async search(businessId: string, query: string, k = 5): Promise<PolicyChunk[]> {
    if (!query.trim()) return [];
    return this.repo.search(businessId, await this.llm.embed(query), k);
  }
}

async function extractText(file: { buffer: Buffer; mimetype: string; originalname: string }): Promise<string> {
  const name = file.originalname.toLowerCase();
  if (file.mimetype === 'application/pdf' || name.endsWith('.pdf')) {
    const { PDFParse } = await import('pdf-parse');
    const parser = new PDFParse({ data: new Uint8Array(file.buffer) });
    try {
      return (await parser.getText()).text;
    } finally {
      await parser.destroy();
    }
  }
  if (file.mimetype.startsWith('text/') || name.endsWith('.txt') || name.endsWith('.md')) return file.buffer.toString('utf8');
  throw badRequest('Only PDF or TXT files are supported');
}
