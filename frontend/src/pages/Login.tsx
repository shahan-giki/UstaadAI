import { useState } from 'react';
import { z } from 'zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api/endpoints';
import { LangToggle, NightButton } from '../components/Appearance';
import { Banner } from '../components/Banner';
import { Button, ErrorNote } from '../components/ui';
import { useT } from '../prefs';

const SAMPLE = {
  owner: { email: 'owner@sample.pk', password: 'Owner@123' },
  employee: { email: 'bilal@sample.pk', password: 'Staff@123' },
};

const URDU_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
const ARABIC_DIGITS = '٠١٢٣٤٥٦٧٨٩';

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
  const qc = useQueryClient();
  const nav = useNavigate();
  const [gate, setGate] = useState<'owner' | 'pin'>('owner');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [pin, setPin] = useState('');
  const [pinError, setPinError] = useState('');
  const tt = useT();

  const login = useMutation({
    mutationFn: (c: { email: string; password: string; pin?: string }) => (c.pin ? api.loginPin(c.pin) : api.login(c.email, c.password)),
    onSuccess: ({ user }) => {
      qc.setQueryData(['me'], user);
      nav(user.role === 'owner' ? '/owner' : '/app', { replace: true });
    },
  });

  return (
    <div className="min-h-dvh bg-cotton">
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex h-16 w-full max-w-7xl items-center gap-3 px-4 sm:px-6 lg:px-8">
          <a href="/" className="hidden text-[15px] font-semibold sm:inline">{tt('loginHeading')}</a>
          <div className="ml-auto flex items-center gap-2">
            <LangToggle />
            <NightButton />
            <Link to="/register/owner" className="inline-flex min-h-12 items-center whitespace-nowrap rounded-lg bg-indigo px-4 text-[16px] font-semibold text-white hover:bg-indigo-deep">
              {tt('ctaRegister')}
            </Link>
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-xl space-y-5 px-4 py-8 sm:px-6">
        <Banner kicker={tt('bannerFloor')} title={tt('loginTitle')} line={tt('bannerLoginLine')} />
        <div className="grid grid-cols-2 rounded-lg border border-line bg-surface p-1">
          <button type="button" onClick={() => setGate('owner')} className={`min-h-12 rounded-md font-semibold ${gate === 'owner' ? 'bg-ink text-cotton' : 'text-muted'}`}>
            {tt('ownerLogin')}
          </button>
          <button type="button" onClick={() => setGate('pin')} className={`min-h-12 rounded-md font-semibold ${gate === 'pin' ? 'bg-ink text-cotton' : 'text-muted'}`}>
            {tt('staffPin')}
          </button>
        </div>
        {gate === 'pin' ? (
          <form
            className="space-y-3 rounded-lg border border-line bg-surface p-6"
            onSubmit={(e) => {
              e.preventDefault();
              const parsed = z.string().regex(/^\d{4}$/).safeParse(pin);
              if (!parsed.success) {
                setPinError(tt('pinHint'));
                return;
              }
              setPinError('');
              login.mutate({ email: '', password: '', pin: parsed.data });
            }}
          >
            <p className="text-muted">{tt('pinHint')}</p>
            <Button className="w-full" onClick={() => login.mutate({ email: '', password: '', pin: '2468' })} busy={login.isPending && login.variables?.pin === '2468'}>
              {tt('loginPinBilal')}
            </Button>
            <Button variant="secondary" className="w-full" onClick={() => login.mutate({ email: '', password: '', pin: '1357' })} busy={login.isPending && login.variables?.pin === '1357'}>
              {tt('loginPinSana')}
            </Button>
            <input
              inputMode="numeric"
              autoComplete="off"
              value={pin}
              onChange={(e) => setPin(pinDigits(e.target.value))}
              className="min-h-14 w-full rounded-lg border border-line bg-cotton px-3 text-center text-[28px] tracking-[0.4em]"
              aria-label={tt('staffPin')}
            />
            {pinError && <p className="text-[14px] text-lal">{pinError}</p>}
            <ErrorNote error={login.error} />
            <Button type="submit" className="w-full" busy={login.isPending}>
              {tt('logIn')}
            </Button>
          </form>
        ) : (
        <>
        <div className="space-y-3">
          <Button className="w-full" onClick={() => login.mutate(SAMPLE.owner)} busy={login.isPending && login.variables?.email === SAMPLE.owner.email}>
            {tt('loginOwner')}
          </Button>
          <p className="-mt-1 text-[14px] text-muted">{tt('loginOwnerHint')}</p>
          <Button variant="secondary" className="w-full" onClick={() => login.mutate(SAMPLE.employee)} busy={login.isPending && login.variables?.email === SAMPLE.employee.email}>
            {tt('loginBilal')}
          </Button>
          <p className="-mt-1 text-[14px] text-muted">{tt('loginBilalHint')}</p>
        </div>

        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            login.mutate({ email, password });
          }}
        >
          <p className="font-semibold">{tt('loginOwn')}</p>
          <label className="block">
            <span className="text-[15px] text-muted">{tt('email')}</span>
            <input className="mt-1 min-h-12 w-full rounded-xl border border-line bg-surface px-3" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </label>
          <label className="block">
            <span className="text-[15px] text-muted">{tt('password')}</span>
            <input className="mt-1 min-h-12 w-full rounded-xl border border-line bg-surface px-3" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          </label>
          <ErrorNote error={login.error} />
          <Button variant="secondary" type="submit" className="w-full" busy={login.isPending && login.variables?.email === email}>
            {tt('loginSubmit')}
          </Button>
        </form>
        </>
        )}
      </main>
    </div>
  );
}
