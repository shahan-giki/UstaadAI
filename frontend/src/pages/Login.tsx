import { useState } from 'react';
import { z } from 'zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { api } from '../api/endpoints';
import { useSession } from '../auth';
import { LangToggle, NightButton } from '../components/Appearance';
import { BrandMark } from '../components/Avatar';
import { Button, ErrorNote, Spinner } from '../components/ui';
import { useT } from '../prefs';

const URDU_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
const ARABIC_DIGITS = '٠١٢٣٤٥٦٧٨٩';

const OwnerLogin = z.object({
  email: z.email(),
  password: z.string().min(1).max(200),
});

const StaffLogin = z.object({
  shop: z.string().trim().min(3).max(40),
  pin: z.string().regex(/^\d{4}$/),
});

type Gate = { kind: 'owner' } | { kind: 'staff' };

function pinDigits(raw: string): string {
  const mapped = [...raw]
    .map((ch) => {
      const urdu = URDU_DIGITS.indexOf(ch);
      if (urdu >= 0) return String(urdu);
      const arabic = ARABIC_DIGITS.indexOf(ch);
      if (arabic >= 0) return String(arabic);
      return ch;
    })
    .join('');
  return mapped.replace(/\D/g, '').slice(0, 4);
}

export default function Login() {
  const session = useSession();
  const qc = useQueryClient();
  const nav = useNavigate();
  const tt = useT();
  const [gate, setGate] = useState<Gate>({ kind: 'owner' });
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [shop, setShop] = useState('');
  const [pin, setPin] = useState('');
  const [formError, setFormError] = useState('');

  const login = useMutation({
    mutationFn: (body: z.infer<typeof OwnerLogin> | z.infer<typeof StaffLogin>) =>
      'email' in body ? api.login(body.email, body.password) : api.loginPin(body.shop, body.pin),
    onSuccess: ({ user }) => {
      qc.setQueryData(['me'], user);
      nav(user.role === 'owner' ? '/owner' : '/app', { replace: true });
    },
  });

  if (session.status === 'loading') return <Spinner label={tt('loading')} />;
  if (session.status === 'authenticated') return <Navigate to={session.user.role === 'owner' ? '/owner' : '/app'} replace />;

  const field = 'mt-1 min-h-12 w-full rounded-lg border border-line bg-cotton px-3';

  return (
    <div className="min-h-dvh bg-cotton">
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex min-h-16 w-full max-w-7xl items-center gap-3 px-4 py-2 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-2 font-semibold">
            <BrandMark />
            <span>SkillPilot</span>
          </Link>
          <div className="ml-auto flex items-center gap-2">
            <LangToggle />
            <NightButton />
            <Link to="/register" className="inline-flex min-h-12 items-center whitespace-nowrap rounded-lg bg-indigo px-4 text-[16px] font-semibold text-white hover:bg-indigo-deep">
              {tt('ctaRegister')}
            </Link>
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-xl space-y-5 px-4 py-8 sm:px-6">
        <div>
          <h1 className="text-[28px] font-semibold">{tt('loginTitle')}</h1>
          <p className="mt-1 text-muted">{tt('loginOwn')}</p>
        </div>
        <div className="grid grid-cols-2 rounded-lg border border-line bg-surface p-1">
          <button type="button" onClick={() => setGate({ kind: 'owner' })} className={`min-h-12 rounded-md font-semibold ${gate.kind === 'owner' ? 'bg-ink text-cotton' : 'text-muted'}`}>
            {tt('ownerLoginTab')}
          </button>
          <button type="button" onClick={() => setGate({ kind: 'staff' })} className={`min-h-12 rounded-md font-semibold ${gate.kind === 'staff' ? 'bg-ink text-cotton' : 'text-muted'}`}>
            {tt('staffPin')}
          </button>
        </div>
        {gate.kind === 'staff' ? (
          <form
            className="space-y-3 rounded-lg border border-line bg-surface p-6"
            onSubmit={(e) => {
              e.preventDefault();
              const parsed = StaffLogin.safeParse({ shop, pin });
              if (!parsed.success) {
                setFormError(tt('staffShopHint'));
                return;
              }
              setFormError('');
              login.mutate(parsed.data);
            }}
          >
            <p className="text-muted">{tt('staffShopHint')}</p>
            <label className="block">
              <span className="text-[15px] text-muted">{tt('staffShop')}</span>
              <input className={field} autoComplete="off" value={shop} onChange={(e) => setShop(e.target.value)} required />
            </label>
            <label className="block">
              <span className="text-[15px] text-muted">{tt('staffPin')}</span>
              <input
                inputMode="numeric"
                autoComplete="off"
                value={pin}
                onChange={(e) => setPin(pinDigits(e.target.value))}
                className="mt-1 min-h-14 w-full rounded-lg border border-line bg-cotton px-3 text-center text-[28px] tracking-[0.4em]"
                aria-label={tt('staffPin')}
              />
            </label>
            {formError && <p className="text-[14px] text-lal">{formError}</p>}
            <ErrorNote error={login.error} />
            <Button type="submit" className="w-full" busy={login.isPending}>
              {tt('logIn')}
            </Button>
          </form>
        ) : (
          <form
            className="space-y-3 rounded-lg border border-line bg-surface p-6"
            onSubmit={(e) => {
              e.preventDefault();
              const parsed = OwnerLogin.safeParse({ email, password });
              if (!parsed.success) {
                setFormError(tt('loginOwn'));
                return;
              }
              setFormError('');
              login.mutate(parsed.data);
            }}
          >
            <label className="block">
              <span className="text-[15px] text-muted">{tt('email')}</span>
              <input className={field} type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </label>
            <label className="block">
              <span className="text-[15px] text-muted">{tt('password')}</span>
              <input className={field} type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
            </label>
            {formError && <p className="text-[14px] text-lal">{formError}</p>}
            <ErrorNote error={login.error} />
            <Button type="submit" className="w-full" busy={login.isPending}>
              {tt('loginSubmit')}
            </Button>
          </form>
        )}
      </main>
    </div>
  );
}
