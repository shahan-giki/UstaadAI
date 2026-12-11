import type { Language } from '../api/types';

const OPTIONS = [
  { id: 'roman_ur' as const, label: 'Roman Urdu' },
  { id: 'ur' as const, label: 'اردو' },
];

/** Two fixed choices. The words do not swap script when the selection changes. */
export function LanguageSwitcher({
  value,
  onChange,
  tone = 'light',
}: {
  value: Language;
  onChange: (lang: 'ur' | 'roman_ur') => void;
  tone?: 'light' | 'onIndigo';
}) {
  const selected = value === 'ur' ? 'ur' : 'roman_ur';
  const track = tone === 'onIndigo' ? 'bg-black/15' : 'bg-surface shadow-[inset_0_0_0_1px_var(--color-line)]';

  return (
    <div role="radiogroup" aria-label="Language" className={`grid grid-cols-2 gap-1 rounded-2xl p-1 ${track}`}>
      {OPTIONS.map((opt) => {
        const on = selected === opt.id;
        const face =
          tone === 'onIndigo'
            ? on
              ? 'bg-surface text-indigo shadow-sm'
              : 'text-white'
            : on
              ? 'bg-indigo text-white shadow-sm'
              : 'text-ink';
        return (
          <button
            key={opt.id}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange(opt.id)}
            className={`flex min-h-16 items-center justify-center rounded-xl px-3 text-[16px] font-semibold ${face}`}
          >
            {opt.id === 'ur' ? <span className="urdu-label">{opt.label}</span> : opt.label}
          </button>
        );
      })}
    </div>
  );
}
