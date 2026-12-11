import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { api } from '../api/endpoints';
import { NightButton } from '../components/Appearance';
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
      <header className="bg-indigo text-white">
        <div className="ajrak-band" />
        <div className="flex items-start justify-between gap-3 px-5 py-4">
          <div className="min-w-0">
            <p className="text-[15px] text-white/75">SkillPilot</p>
            <h1 className="mt-1 text-[26px] font-bold leading-tight">{tt('loginTitle')}</h1>
          </div>
          <NightButton light />
        </div>
      </header>

      <main className="flex-1 space-y-5 px-4 py-5">
        <section aria-labelledby="how-to-start">
          <h2 id="how-to-start" className="text-[18px] font-semibold">
            {tt('loginStepsTitle')}
          </h2>
          <ol className="mt-2 space-y-1 text-[16px] text-ink">
            <li>{tt('loginStep1')}</li>
            <li>{tt('loginStep2')}</li>
            <li>{tt('loginStep3')}</li>
            <li>{tt('loginStep4')}</li>
          </ol>
        </section>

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

        <div className="space-y-2 rounded-2xl border border-line bg-surface p-3" aria-label={tt('loginExample')}>
          <div className="max-w-[92%] rounded-2xl rounded-tl-sm bg-cotton px-4 py-2">
            <p className="text-[16px]">{tt('loginCustomerLine')}</p>
            <p className="text-[13px] text-muted">{tt('loginCustomer')}</p>
          </div>
          <div className="ms-auto max-w-[92%] rounded-2xl rounded-tr-sm bg-bubble-me px-4 py-2">
            <p className="text-[16px]">{tt('loginReply')}</p>
          </div>
          <p className="text-[14px] text-[#7a5306]">{tt('loginPolicy')}</p>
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
