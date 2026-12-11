import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { api } from '../api/endpoints';
import { Button, ErrorNote, SampleDataBadge } from '../components/ui';

const SAMPLE = {
  owner: { email: 'owner@sample.pk', password: 'Owner@123' },
  employee: { email: 'bilal@sample.pk', password: 'Staff@123' },
};

export default function Login() {
  const qc = useQueryClient();
  const nav = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const login = useMutation({
    mutationFn: (c: { email: string; password: string }) => api.login(c.email, c.password),
    onSuccess: ({ user }) => {
      qc.setQueryData(['me'], user);
      nav(user.role === 'owner' ? '/owner' : '/app', { replace: true });
    },
  });

  return (
    <div className="mx-auto flex min-h-dvh max-w-[480px] flex-col bg-cotton">
      <div className="bg-indigo px-5 pb-8 pt-0 text-white">
        <div className="-mx-5 ajrak-band" />
        <p className="mt-6 text-[15px] text-white/75">SkillPilot</p>
        <h1 className="mt-1 text-[30px] font-bold leading-tight">Naye staff ki training, aap ki dukaan ke apne qawaid par.</h1>

        <section aria-labelledby="how-to-start" className="mt-5">
          <h2 id="how-to-start" className="text-[18px] font-semibold">
            Pehle yeh, phir woh
          </h2>
          <ol className="mt-2 space-y-1 text-[16px] text-white/90">
            <li>1. Owner login — naye scenarios approve karein</li>
            <li>2. Log out, phir Bilal login</li>
            <li>3. Ek scenario kholein aur jawab dein</li>
            <li>4. Owner wapas — Confirm Ready</li>
          </ol>
          <div className="mt-4 space-y-3">
            <Button variant="secondary" className="w-full" onClick={() => login.mutate(SAMPLE.owner)} busy={login.isPending && login.variables?.email === SAMPLE.owner.email}>
              1. Login as Owner
            </Button>
            <p className="-mt-1 text-[14px] text-white/75">Qawaid dekhein, scenarios banayein, Approve dabayein.</p>
            <Button variant="secondary" className="w-full" onClick={() => login.mutate(SAMPLE.employee)} busy={login.isPending && login.variables?.email === SAMPLE.employee.email}>
              2. Login as Bilal
            </Button>
            <p className="-mt-1 text-[14px] text-white/75">Jab owner approve kar chuke hon, practice karein.</p>
            <SampleDataBadge />
          </div>
        </section>

        {/* The product in one glance: an AI customer, in Urdu, and the shop's own rule it's judged against. */}
        <div className="mt-6 space-y-2" aria-label="Example conversation">
          <div className="max-w-[88%] rounded-2xl rounded-tl-sm bg-white px-4 py-2 text-ink">
            <p className="urdu text-[18px]" dir="rtl" lang="ur">
              میں نے یہ سوٹ دس دن پہلے لیا تھا، مجھے پورے پیسے واپس چاہئیں!
            </p>
            <p className="text-[13px] text-muted">Ayesha · AI customer, naraz</p>
          </div>
          <div className="ml-auto max-w-[88%] rounded-2xl rounded-tr-sm bg-bubble-me px-4 py-2 text-ink">
            <p className="text-[16px]">Maazrat, 7 din ke baad exchange nahi hota… lekin main aap ke liye store credit dekh leta hoon.</p>
          </div>
          <p className="pt-1 text-[14px] text-haldi">Policy check: no cash refund ✓ polite ✓ offered credit ✓</p>
        </div>
      </div>

      <div className="flex-1 space-y-5 px-5 py-6">
        <form
          className="space-y-3 border-t border-line pt-5"
          onSubmit={(e) => {
            e.preventDefault();
            login.mutate({ email, password });
          }}
        >
          <p className="font-semibold">Apne account se login</p>
          <label className="block">
            <span className="text-[15px] text-muted">Email</span>
            <input className="mt-1 min-h-12 w-full rounded-xl border border-line bg-white px-3" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </label>
          <label className="block">
            <span className="text-[15px] text-muted">Password</span>
            <input className="mt-1 min-h-12 w-full rounded-xl border border-line bg-white px-3" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          </label>
          <ErrorNote error={login.error} />
          <Button variant="secondary" type="submit" className="w-full" busy={login.isPending && login.variables?.email === email}>
            Log in
          </Button>
        </form>
      </div>
    </div>
  );
}
