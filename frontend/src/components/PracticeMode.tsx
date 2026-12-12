import { isUrduScript } from '../i18n/strings';

export type InputMode = 'text' | 'voice' | 'video';

/** Type, speak, or video. Same scored practice either way. */
export function PracticeModePicker({ value, onChange, labels }: { value: InputMode; onChange: (m: InputMode) => void; labels: Record<InputMode, string> }) {
  return (
    <div role="radiogroup" aria-label="Reply mode" className="grid grid-cols-3 gap-1 rounded-2xl bg-surface p-1 shadow-[inset_0_0_0_1px_var(--color-line)]">
      {(['text', 'voice', 'video'] as const).map((m) => {
        const urdu = isUrduScript(labels[m]);
        return (
          <button
            key={m}
            type="button"
            role="radio"
            aria-checked={value === m}
            onClick={() => onChange(m)}
            className={`flex min-h-14 items-center justify-center rounded-lg px-1 text-center text-[15px] font-semibold transition-all duration-300 ${value === m ? 'bg-indigo text-white shadow-sm' : 'text-ink hover:bg-indigo-soft'}`}
          >
            {urdu ? <span className="urdu-label">{labels[m]}</span> : labels[m]}
          </button>
        );
      })}
    </div>
  );
}
