import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api/endpoints';
import { LangToggle, NightButton } from '../components/Appearance';
import { Banner } from '../components/Banner';
import { Button, ErrorNote, SampleDataBadge } from '../components/ui';
import { useT } from '../prefs';

const SAMPLE = {
  owner: { email: 'owner@sample.pk', password: 'Owner@123' },
  employee: { email: 'bilal@sample.pk', password: 'Staff@123' },
};

export default function Login() {
  const qc = useQueryClient();
  const nav = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const tt = useT();

  const login = useMutation({
    mutationFn: (c: { email: string; password: string }) => api.login(c.email, c.password),
    onSuccess: ({ user }) => {
      qc.setQueryData(['me'], user);
      nav(user.role === 'owner' ? '/owner' : '/app', { replace: true });
    },
  });

  return (
    <div className="mx-auto flex min-h-dvh max-w-[480px] flex-col bg-cotton">
      <header className="flex items-center justify-between gap-3 border-b border-line bg-surface px-4 py-3">
        <div className="flex items-center gap-3">
          <a href="/" className="text-[15px] font-semibold">{tt('loginHeading')}</a>
          <Link to="/register/owner" className="text-[14px] font-semibold text-indigo">{tt('ctaRegister')}</Link>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <LangToggle />
          <NightButton />
        </div>
      </header>

      <main className="flex-1 space-y-5 px-4 py-5">
        <Banner kicker={tt('bannerFloor')} title={tt('loginTitle')} line={tt('bannerLoginLine')} />
        <div className="space-y-3">
          <Button className="w-full" onClick={() => login.mutate(SAMPLE.owner)} busy={login.isPending && login.variables?.email === SAMPLE.owner.email}>
            {tt('loginOwner')}
          </Button>
          <p className="-mt-1 text-[14px] text-muted">{tt('loginOwnerHint')}</p>
          <Button variant="secondary" className="w-full" onClick={() => login.mutate(SAMPLE.employee)} busy={login.isPending && login.variables?.email === SAMPLE.employee.email}>
            {tt('loginBilal')}
          </Button>
          <p className="-mt-1 text-[14px] text-muted">{tt('loginBilalHint')}</p>
          <SampleDataBadge />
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
      </main>
    </div>
  );
}
