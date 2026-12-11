import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';
import { isUrduScript } from '../i18n/strings';
import { useT } from '../prefs';

/** Required on every screen that shows seeded content. */
export function SampleDataBadge({ className = '' }: { className?: string }) {
  const tt = useT();
  const label = tt('sampleBadge');
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border border-haldi/60 bg-haldi-soft px-2.5 py-0.5 text-[13px] font-medium text-[#7a5306] ${className}`}
      title="All names, policies and records here are invented for the demo"
    >
      <svg aria-hidden width="12" height="12" viewBox="0 0 12 12"><path d="M6 1l1.4 3.2L11 4.6 8.3 7l.8 3.5L6 8.7 2.9 10.5 3.7 7 1 4.6l3.6-.4z" fill="currentColor" /></svg>
      {isUrduScript(label) ? <span className="urdu-label text-[1rem]">{label}</span> : label}
    </span>
  );
}

/** Renders Urdu script RTL in Nastaliq; everything else as normal LTR text. */
export function SmartText({ text, className = '' }: { text: string; className?: string }) {
  const urdu = isUrduScript(text);
  return (
    <span dir={urdu ? 'rtl' : 'ltr'} lang={urdu ? 'ur' : undefined} className={`${urdu ? 'urdu block' : ''} ${className}`}>
      {text}
    </span>
  );
}

export function Spinner({ label }: { label?: string }) {
  return (
    <div role="status" className="flex items-center gap-3 py-6 text-muted">
      <span className="h-5 w-5 animate-spin rounded-full border-2 border-indigo/25 border-t-indigo" />
      {label && <span>{label}</span>}
    </div>
  );
}

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="rounded-xl border border-dashed border-line bg-surface/80 px-5 py-8 text-center">
      <p className="font-semibold text-ink">{title}</p>
      {children && <div className="mt-2 text-muted">{children}</div>}
    </div>
  );
}

export function ErrorNote({ error }: { error: unknown }) {
  if (!error) return null;
  return <p className="rounded-lg bg-lal-soft px-3 py-2 text-[15px] text-lal">{error instanceof Error ? error.message : String(error)}</p>;
}

type BtnVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'success';
const variants: Record<BtnVariant, string> = {
  primary: 'bg-indigo text-white hover:bg-indigo-deep',
  secondary: 'bg-surface text-indigo border border-indigo/30 hover:border-indigo',
  ghost: 'text-indigo hover:bg-indigo-soft',
  danger: 'bg-surface text-lal border border-lal/40 hover:bg-lal-soft',
  success: 'bg-mehndi text-white hover:brightness-95',
};

export function Button({ variant = 'primary', className = '', busy, children, ...rest }: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: BtnVariant; busy?: boolean }) {
  return (
    <button
      {...rest}
      disabled={rest.disabled || busy}
      className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-4 font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-55 ${variants[variant]} ${className}`}
    >
      {busy && <span className="h-4 w-4 animate-spin rounded-full border-2 border-current/30 border-t-current" />}
      {children}
    </button>
  );
}

// ---- Toasts ---------------------------------------------------------------
type Toast = { id: number; text: string; tone: 'ok' | 'error' };
const ToastCtx = createContext<(text: string, tone?: Toast['tone']) => void>(() => {});

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const push = useCallback((text: string, tone: Toast['tone'] = 'ok') => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, text, tone }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4000);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-24 z-50 flex flex-col items-center gap-2 px-4">
        {toasts.map((t) => (
          <div key={t.id} className={`pointer-events-auto max-w-[440px] rounded-xl px-4 py-3 text-[15px] text-white shadow-lg ${t.tone === 'error' ? 'bg-lal' : 'bg-ink'}`}>
            {t.text}
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

export const useToast = () => useContext(ToastCtx);
