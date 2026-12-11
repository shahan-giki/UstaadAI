/**
 * Section-aware chunking for policy documents.
 * Shop policies are short numbered sections ("2. RETURNS…"), so we keep each paragraph/section whole
 * (best retrieval precision), merge tiny ones, and only split sections longer than ~500 tokens,
 * with a ~50-token overlap between the pieces.
 */
const CHARS_PER_TOKEN = 4; // rough estimate for English/Roman Urdu text

export interface ChunkOptions {
  maxTokens?: number;
  overlapTokens?: number;
  minTokens?: number;
}

export function chunkPolicy(text: string, opts: ChunkOptions = {}): string[] {
  const maxChars = (opts.maxTokens ?? 500) * CHARS_PER_TOKEN;
  const overlapChars = (opts.overlapTokens ?? 50) * CHARS_PER_TOKEN;
  const minChars = (opts.minTokens ?? 40) * CHARS_PER_TOKEN;

  const paragraphs = text
    .replace(/\r\n/g, '\n')
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);

  // Merge very small paragraphs (titles, one-liners) into the next one.
  const merged: string[] = [];
  let carry = '';
  for (const p of paragraphs) {
    const joined = carry ? `${carry}\n${p}` : p;
    if (joined.length < minChars) carry = joined;
    else {
      merged.push(joined);
      carry = '';
    }
  }
  if (carry) merged.length ? (merged[merged.length - 1] += `\n${carry}`) : merged.push(carry);

  // Split anything too long, on sentence boundaries, with overlap.
  const chunks: string[] = [];
  for (const m of merged) {
    if (m.length <= maxChars) {
      chunks.push(m);
      continue;
    }
    const sentences = m.match(/[^.!?\n]+[.!?]?(\s+|$)/g) ?? [m];
    let current = '';
    for (const s of sentences) {
      if ((current + s).length > maxChars && current) {
        chunks.push(current.trim());
        current = current.slice(-overlapChars) + s;
      } else current += s;
    }
    if (current.trim()) chunks.push(current.trim());
  }
  return chunks;
}
