export type InputMode = 'text' | 'voice' | 'video';

/** Type, speak, or video. Same scored practice either way. */
export function PracticeModePicker({ value, onChange, labels }: { value: InputMode; onChange: (m: InputMode) => void; labels: Record<InputMode, string> }) {
  return (
    <div role="radiogroup" aria-label="Reply mode" className="grid grid-cols-3 rounded-xl bg-white p-1 shadow-[inset_0_0_0_1px_var(--color-line)]">
      {(['text', 'voice', 'video'] as const).map((m) => (
        <button
          key={m}
          type="button"
          role="radio"
          aria-checked={value === m}
          onClick={() => onChange(m)}
          className={`min-h-12 rounded-lg px-1 text-[15px] font-semibold ${value === m ? 'bg-indigo text-white' : 'text-muted'}`}
        >
          {labels[m]}
        </button>
      ))}
    </div>
  );
}
