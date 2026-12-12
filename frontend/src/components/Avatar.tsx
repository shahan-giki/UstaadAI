/** A photo when we have one. Otherwise the person's initials, never an empty circle. */
export function Avatar({ name, src, className = 'h-10 w-10' }: { name: string; src?: string | null; className?: string }) {
  const initials = name
    .replace(/\s*\([^)]*\)/g, '')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');
  if (src) return <img src={src} alt="" className={`${className} shrink-0 rounded-full object-cover`} />;
  return (
    <span aria-hidden className={`${className} inline-flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-indigo to-cyan text-[13px] font-semibold text-white`}>
      {initials || '·'}
    </span>
  );
}

const FACES = ['#C47A5A', '#8C5A3C', '#D7A07A', '#6E4A3A', '#A86B4E', '#E0B89A'] as const;

/** A stable drawn face for a customer, so the chat is not a grey letter. */
export function PersonaFace({ name, className = 'h-10 w-10' }: { name: string; className?: string }) {
  const n = [...name].reduce((s, c) => s + c.charCodeAt(0), 0);
  const skin = FACES[n % FACES.length];
  const smile = n % 2 === 0;
  return (
    <svg aria-hidden viewBox="0 0 64 64" className={`${className} shrink-0`}>
      <circle cx="32" cy="32" r="32" fill={skin} />
      <circle cx="24" cy="28" r="2.4" fill="#1C1917" />
      <circle cx="40" cy="28" r="2.4" fill="#1C1917" />
      {smile ? <path d="M24 40c3 4 13 4 16 0" fill="none" stroke="#1C1917" strokeWidth="2" strokeLinecap="round" /> : <path d="M24 42c3-3 13-3 16 0" fill="none" stroke="#1C1917" strokeWidth="2" strokeLinecap="round" />}
    </svg>
  );
}

let brandSeq = 0;

/** UstaadAI mark: a "U" for ustaad on a violet-to-cyan tile, with a small spark for the AI. */
export function BrandMark({ className = 'h-8 w-8' }: { className?: string }) {
  const id = `bm${++brandSeq}`;
  return (
    <svg aria-hidden viewBox="0 0 32 32" className={className}>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#7c3aed" />
          <stop offset="1" stopColor="#0891b2" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="9" fill={`url(#${id})`} />
      <path d="M10 9v8a6 6 0 0 0 12 0V9" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" />
      <circle cx="23.5" cy="7.5" r="2" fill="#a5f3fc" />
    </svg>
  );
}
