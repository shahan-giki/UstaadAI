import fs from 'node:fs/promises';
import path from 'node:path';
import { GetObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

/** Adapter for file storage: policy uploads and generated speech MP3s. */
export interface FileStorage {
  put(key: string, body: Buffer, contentType: string): Promise<void>;
  /** A URL the browser can fetch (presigned for S3, an /api/files route locally). */
  url(key: string, expiresSeconds?: number): Promise<string>;
  read(key: string): Promise<Buffer>;
}

export class LocalStorage implements FileStorage {
  constructor(private root: string) {}

  private safePath(key: string) {
    const p = path.resolve(this.root, key);
    if (!p.startsWith(path.resolve(this.root))) throw new Error('Invalid storage key');
    return p;
  }

  async put(key: string, body: Buffer) {
    const p = this.safePath(key);
    await fs.mkdir(path.dirname(p), { recursive: true });
    await fs.writeFile(p, body);
  }

  async url(key: string) {
    return `/api/files/${key.split('/').map(encodeURIComponent).join('/')}`;
  }

  read(key: string) {
    return fs.readFile(this.safePath(key));
  }
}

/**
 * Private bucket (Block Public Access on, SSE-S3). The browser only ever gets short-lived presigned GET URLs.
 * Voice clips live under audio/ and a lifecycle rule deletes them after 1 day (see infra/).
 */
export class S3Storage implements FileStorage {
  private s3: S3Client;
  constructor(
    private bucket: string,
    region: string,
  ) {
    if (!bucket) throw new Error('S3_UPLOADS_BUCKET is required when STORAGE=s3');
    this.s3 = new S3Client({ region });
  }

  async put(key: string, body: Buffer, contentType: string) {
    await this.s3.send(new PutObjectCommand({ Bucket: this.bucket, Key: key, Body: body, ContentType: contentType, ServerSideEncryption: 'AES256' }));
  }

  url(key: string, expiresSeconds = 900) {
    return getSignedUrl(this.s3, new GetObjectCommand({ Bucket: this.bucket, Key: key }), { expiresIn: expiresSeconds });
  }

  async read(key: string) {
    const r = await this.s3.send(new GetObjectCommand({ Bucket: this.bucket, Key: key }));
    return Buffer.from(await r.Body!.transformToByteArray());
  }
}
