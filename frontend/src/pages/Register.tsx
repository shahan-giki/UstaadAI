import { useState, type Dispatch, type SetStateAction } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router-dom';
import type { ZodError } from 'zod';
import { api } from '../api/endpoints';
import type { Industry, Language } from '../api/types';
import { LangToggle, NightButton } from '../components/Appearance';
import { BrandMark } from '../components/Avatar';
import { Button } from '../components/ui';
import { useT, useUiLang } from '../prefs';
import { BusinessStep, INDUSTRY_OPTIONS, OwnerStep, RulesStep, STARTERS, StaffMember, emptyStaff, type StaffDraft } from '../register/schema';

const field = 'mt-1 min-h-12 w-full rounded-2xl border border-line bg-surface shadow-[0_1px_2px_rgba(14,16,36,0.04)] px-3';

function fieldErrors(error: ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? 'form');
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}

export default function Register() {
  const tt = useT();
  const lang = useUiLang();
  const nav = useNavigate();
  const qc = useQueryClient();
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [businessName, setBusinessName] = useState('');
  const [industry, setIndustry] = useState<Industry>('retail_clothing');
  const [city, setCity] = useState('');
  const [logo, setLogo] = useState<File | null>(null);
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [ownerName, setOwnerName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [photo, setPhoto] = useState<File | null>(null);
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [policyTitle, setPolicyTitle] = useState(STARTERS.retail_clothing.title);
  const [policyText, setPolicyText] = useState('');
  const [policyFile, setPolicyFile] = useState<File | null>(null);
  const [staff, setStaff] = useState<StaffDraft[]>([]);

  const steps = [tt('regBusiness'), tt('regOwner'), tt('regRules'), tt('regStaff')];

  const submit = useMutation({
    mutationFn: async () => {
      const fd = new FormData();
      fd.append(
        'payload',
        JSON.stringify({
          businessName,
          industry,
          city,
          ownerName,
          email,
          password,
          phone,
          policyTitle,
          policyText: policyFile ? undefined : policyText,
          staff: staff.map(({ photo: _photo, ...member }) => member),
        }),
      );
      if (policyFile) fd.append('policyFile', policyFile);
      const created = await api.register(fd);
      if (logo) await api.uploadLogo(logo);
      if (photo) await api.uploadMyPhoto(photo);
      await Promise.all(created.staff.map((member, i) => (staff[i]?.photo ? api.uploadStaffPhoto(member.id, staff[i].photo) : Promise.resolve(null))));
      return created.user;
    },
    onSuccess: (user) => {
      qc.setQueryData(['me'], user);
      nav('/owner', { replace: true });
    },
  });

  const go = () => {
    if (step === 0) {
      const parsed = BusinessStep.safeParse({ businessName, industry, city, logo });
      if (!parsed.success) return setErrors(fieldErrors(parsed.error));
    }
    if (step === 1) {
      const parsed = OwnerStep.safeParse({ ownerName, email, password, phone, photo });
      if (!parsed.success) return setErrors(fieldErrors(parsed.error));
    }
    if (step === 2) {
      const parsed = RulesStep.safeParse({ policyTitle, policyText, policyFile });
      if (!parsed.success) return setErrors(fieldErrors(parsed.error));
    }
    if (step === 3) {
      for (const member of staff) {
        const parsed = StaffMember.safeParse(member);
        if (!parsed.success) return setErrors(fieldErrors(parsed.error));
      }
      setErrors({});
      submit.mutate();
      return;
    }
    setErrors({});
    setStep((n) => n + 1);
  };

  const pickImage = (file: File | null, setFile: (f: File | null) => void, setUrl: Dispatch<SetStateAction<string | null>>) => {
    setFile(file);
    setUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return file ? URL.createObjectURL(file) : null;
    });
  };

  return (
    <div className="min-h-dvh aurora-bg text-ink">
      <header className="glass sticky top-0 z-20 border-b border-line/70">
        <div className="mx-auto flex h-16 w-full max-w-3xl items-center gap-3 px-4 sm:px-6">
          <Link to="/" className="flex items-center gap-2 font-display text-[18px] font-semibold">
            <BrandMark />
            UstaadAI
          </Link>
          <div className="ml-auto flex items-center gap-1">
            <LangToggle />
            <NightButton />
          </div>
        </div>
      </header>
      <main className="page-enter mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
        <h1 className="text-[32px] font-semibold">{tt('regTitle')}</h1>
        <ol className="mt-4 flex gap-2">
          {steps.map((label, i) => (
            <li key={label} className={`min-h-11 flex-1 border-t-2 pt-2 text-[13px] font-semibold ${i <= step ? 'border-ink text-ink' : 'border-line text-muted'} ${lang === 'ur' ? 'urdu-chip' : ''}`}>
              {label}
            </li>
          ))}
        </ol>

        <div className="mt-6 space-y-4 rounded-2xl border border-line bg-surface shadow-[0_1px_2px_rgba(14,16,36,0.04)] p-6">
          {step === 0 && (
            <>
              <label className="block">
                {tt('name')}
                <input className={field} value={businessName} onChange={(e) => setBusinessName(e.target.value)} />
                {errors.businessName && <span className="text-[14px] text-lal">{errors.businessName}</span>}
              </label>
              <label className="block">
                {tt('businessType')}
                <select className={field} value={industry} onChange={(e) => setIndustry(e.target.value as Industry)}>
                  {INDUSTRY_OPTIONS.map((o) => (
                    <option key={o.id} value={o.id}>
                      {lang === 'ur' ? o.ur : o.en}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block">
                {tt('city')}
                <input className={field} value={city} onChange={(e) => setCity(e.target.value)} />
                {errors.city && <span className="text-[14px] text-lal">{errors.city}</span>}
              </label>
              <ImageField label={tt('logo')} url={logoUrl} onPick={(f) => pickImage(f, setLogo, setLogoUrl)} />
            </>
          )}
          {step === 1 && (
            <>
              <label className="block">
                {tt('name')}
                <input className={field} value={ownerName} onChange={(e) => setOwnerName(e.target.value)} />
                {errors.ownerName && <span className="text-[14px] text-lal">{errors.ownerName}</span>}
              </label>
              <label className="block">
                {tt('emailLogin')}
                <input className={field} type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
                {errors.email && <span className="text-[14px] text-lal">{errors.email}</span>}
              </label>
              <label className="block">
                {tt('tempPassword')}
                <input className={field} type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
                {errors.password && <span className="text-[14px] text-lal">{errors.password}</span>}
              </label>
              <label className="block">
                {tt('phone')}
                <input className={field} value={phone} onChange={(e) => setPhone(e.target.value)} />
                {errors.phone && <span className="text-[14px] text-lal">{errors.phone}</span>}
              </label>
              <ImageField label={tt('ownerPhoto')} url={photoUrl} onPick={(f) => pickImage(f, setPhoto, setPhotoUrl)} />
            </>
          )}
          {step === 2 && (
            <>
              <button
                type="button"
                className="min-h-11 font-semibold text-indigo"
                onClick={() => {
                  const starter = STARTERS[industry];
                  setPolicyTitle(starter.title);
                  setPolicyText(starter.text);
                  setPolicyFile(null);
                }}
              >
                {tt('useTemplate')}
              </button>
              <label className="block">
                {tt('name')}
                <input className={field} value={policyTitle} onChange={(e) => setPolicyTitle(e.target.value)} />
              </label>
              <label className="block">
                {tt('regRules')}
                <textarea className={`${field} min-h-40 py-2`} value={policyText} onChange={(e) => setPolicyText(e.target.value)} />
                {errors.policyText && <span className="text-[14px] text-lal">{errors.policyText}</span>}
              </label>
              <label className="block text-[15px]">
                PDF / TXT
                <input
                  type="file"
                  accept=".pdf,.txt,application/pdf,text/plain"
                  className="mt-1 block w-full"
                  onChange={(e) => setPolicyFile(e.target.files?.[0] ?? null)}
                />
              </label>
            </>
          )}
          {step === 3 && (
            <>
              <p className="text-muted">{tt('pinPrivate')}</p>
              {staff.map((member, i) => (
                <StaffFields
                  key={i}
                  member={member}
                  onChange={(next) => setStaff((rows) => rows.map((row, n) => (n === i ? next : row)))}
                  onRemove={() => setStaff((rows) => rows.filter((_, n) => n !== i))}
                />
              ))}
              {errors.name && <p className="text-[14px] text-lal">{errors.name}</p>}
              {errors.email && <p className="text-[14px] text-lal">{errors.email}</p>}
              <button type="button" className="min-h-11 font-semibold text-indigo" onClick={() => setStaff((rows) => [...rows, emptyStaff()])}>
                {tt('addStaffRow')}
              </button>
            </>
          )}
          {submit.isError && <p className="text-[15px] text-lal">{(submit.error as Error).message}</p>}
          <div className="flex gap-2 pt-2">
            {step > 0 && (
              <Button type="button" variant="secondary" onClick={() => setStep((n) => n - 1)}>
                {tt('back')}
              </Button>
            )}
            <Button type="button" className="min-h-14 flex-1 text-[18px]" onClick={go} busy={submit.isPending}>
              {step === 3 ? tt('ctaRegister') : tt('next')}
            </Button>
          </div>
        </div>
      </main>
    </div>
  );
}

function ImageField({ label, url, onPick }: { label: string; url: string | null; onPick: (file: File | null) => void }) {
  return (
    <label className="block">
      {label}
      <span className="mt-2 flex items-center gap-3">
        {url ? <img src={url} alt="" className="h-16 w-16 rounded-full object-cover" /> : <span className="flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-indigo to-cyan text-white">+</span>}
        <input type="file" accept="image/png,image/jpeg,image/webp" className="block text-[14px]" onChange={(e) => onPick(e.target.files?.[0] ?? null)} />
      </span>
    </label>
  );
}

function StaffFields({ member, onChange, onRemove }: { member: StaffDraft; onChange: (m: StaffDraft) => void; onRemove: () => void }) {
  const tt = useT();
  const set = (k: keyof StaffDraft) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => onChange({ ...member, [k]: e.target.value });
  return (
    <div className="grid gap-3 border-t border-line pt-4 sm:grid-cols-2">
      <label>
        {tt('name')}
        <input className={field} value={member.name} onChange={set('name')} />
      </label>
      <label>
        {tt('job')}
        <input className={field} value={member.jobTitle} onChange={set('jobTitle')} />
      </label>
      <label>
        {tt('emailLogin')}
        <input className={field} type="email" value={member.email} onChange={set('email')} />
      </label>
      <label>
        {tt('language')}
        <select className={field} value={member.preferredLanguage} onChange={(e) => onChange({ ...member, preferredLanguage: e.target.value as Language })}>
          <option value="en">English</option>
          <option value="ur">اردو</option>
          <option value="roman_ur">Roman Urdu</option>
        </select>
      </label>
      <label>
        {tt('staffPhoto')}
        <input type="file" accept="image/png,image/jpeg,image/webp" className="mt-2 block" onChange={(e) => onChange({ ...member, photo: e.target.files?.[0] ?? null })} />
      </label>
      <button type="button" onClick={onRemove} className="min-h-11 text-start text-[14px] font-semibold text-lal">
        {tt('close')}
      </button>
    </div>
  );
}
