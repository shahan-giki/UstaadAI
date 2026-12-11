import { randomUUID } from 'node:crypto';
import { badRequest } from '../../shared/errors';
import type { FileStorage } from '../../shared/storage';

const IMAGES: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
};

/** One place that accepts a portrait or a logo. Callers only pass the folder. */
export async function storeImage(storage: FileStorage, folder: string, file: { buffer: Buffer; mimetype: string; size: number }): Promise<string> {
  const ext = IMAGES[file.mimetype];
  if (!ext) throw badRequest('Use a PNG, JPG, or WebP image');
  if (file.size > 2_000_000) throw badRequest('Image must be under 2 MB');
  const key = `${folder}/${randomUUID()}.${ext}`;
  await storage.put(key, file.buffer, file.mimetype);
  return key;
}

/** Practice clips stay even when speech-to-text heard nothing. */
export async function storeClip(storage: FileStorage, folder: string, file: { buffer: Buffer; mimetype: string; size: number }): Promise<string> {
  if (file.size > 20_000_000) throw badRequest('Video must be under 20 MB');
  const webm = file.mimetype.includes('webm');
  const mp4 = file.mimetype.includes('mp4');
  if (!webm && !mp4) throw badRequest('Video must be WebM or MP4');
  const key = `${folder}/${randomUUID()}.${mp4 ? 'mp4' : 'webm'}`;
  await storage.put(key, file.buffer, file.mimetype);
  return key;
}
