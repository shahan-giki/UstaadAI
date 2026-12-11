import { spawn } from 'node:child_process';
import { badRequest } from '../../shared/errors';

export const SAMPLE_RATE = 16_000;
export const MAX_CLIP_SECONDS = 30;

/**
 * Browser recordings are webm/opus (Chrome) or mp4/aac (Safari). Transcribe Streaming wants raw PCM:
 * 16-bit little-endian, mono, 16 kHz. ffmpeg (installed in the Docker image) does the conversion in memory.
 */
export function toPcm16k(input: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const ff = spawn('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-i', 'pipe:0', '-t', String(MAX_CLIP_SECONDS), '-ac', '1', '-ar', String(SAMPLE_RATE), '-f', 's16le', 'pipe:1']);
    const out: Buffer[] = [];
    let err = '';
    ff.stdout.on('data', (d: Buffer) => out.push(d));
    ff.stderr.on('data', (d: Buffer) => (err += d.toString()));
    ff.on('error', (e) => reject(new Error(`ffmpeg not available: ${e.message}`)));
    ff.on('close', (code) => {
      if (code !== 0) return reject(badRequest(`Could not read the audio clip (${err.trim().slice(0, 120) || `ffmpeg exit ${code}`})`));
      const pcm = Buffer.concat(out);
      if (pcm.length < SAMPLE_RATE * 2 * 0.3) return reject(badRequest('The recording is too short. Hold the mic button while you speak.'));
      resolve(pcm);
    });
    ff.stdin.on('error', () => {}); // ffmpeg may close stdin early on bad input; 'close' reports it
    ff.stdin.end(input);
  });
}
