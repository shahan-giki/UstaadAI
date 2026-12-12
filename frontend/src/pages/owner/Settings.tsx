import { useState, type Dispatch, type SetStateAction } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../api/endpoints';
import type { Industry } from '../../api/types';
import { Avatar } from '../../components/Avatar';
import { Button, ErrorNote, Spinner, useToast } from '../../components/ui';
import { useMe } from '../../auth';
import { useT, useUiLang } from '../../prefs';
import { INDUSTRY_OPTIONS } from '../../register/schema';

const field = 'mt-1 min-h-12 w-full rounded-2xl border border-line bg-surface shadow-[0_1px_2px_rgba(14,16,36,0.04)] px-3';

export default function Settings() {
  const business = useQuery({ queryKey: ['business'], queryFn: api.business });
  const me = useMe().data;
  const tt = useT();
  const lang = useUiLang();
  if (business.isLoading || !business.data || !me) return <Spinner label={tt('loading')} />;
  return <SettingsForm key={business.data.business.id} name={business.data.business.name} industry={business.data.business.industry} city={business.data.business.city ?? ''} code={business.data.business.code} logo={business.data.business.logo_url} photo={me.photo_url} owner={me.name} />;
}

function SettingsForm({ name, industry, city, code, logo, photo, owner }: { name: string; industry: Industry; city: string; code: string; logo: string | null; photo: string | null; owner: string }) {
  const tt = useT();
  const lang = useUiLang();
  const toast = useToast();
  const qc = useQueryClient();
  const [form, setForm] = useState({ name, industry, city });
  const save = useMutation({
    mutationFn: async (files: { logo: File | null; photo: File | null }) => {
      await api.updateBusiness(form);
      if (files.logo) await api.uploadLogo(files.logo);
      if (files.photo) await api.uploadMyPhoto(files.photo);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['business'] });
      qc.invalidateQueries({ queryKey: ['me'] });
      toast(tt('saveSettings'));
    },
  });
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const take = (file: File | null, setFile: (f: File | null) => void, setPreview: Dispatch<SetStateAction<string | null>>) => {
    setFile(file);
    setPreview((prev) => {
      if (prev?.startsWith('blob:')) URL.revokeObjectURL(prev);
      return file ? URL.createObjectURL(file) : null;
    });
  };

  return (
    <form
      className="mx-auto max-w-3xl space-y-6"
      onSubmit={(e) => {
        e.preventDefault();
        save.mutate({ logo: logoFile, photo: photoFile });
      }}
    >
      <h1 className="text-[28px] font-semibold">{tt('settingsTitle')}</h1>
      <ErrorNote error={save.error} />
      <section className="grid gap-4 rounded-2xl border border-line bg-surface shadow-[0_1px_2px_rgba(14,16,36,0.04)] p-6 md:grid-cols-2">
        <p className="md:col-span-2 text-[15px] text-muted">
          {tt('shopCode')}: <span className="font-semibold tracking-wide text-ink">{code}</span>
        </p>
        <label className="block md:col-span-2">
          {tt('name')}
          <input className={field} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required minLength={2} />
        </label>
        <label className="block">
          {tt('businessType')}
          <select className={field} value={form.industry} onChange={(e) => setForm({ ...form, industry: e.target.value as Industry })}>
            {INDUSTRY_OPTIONS.map((o) => (
              <option key={o.id} value={o.id}>
                {lang === 'ur' ? o.ur : o.en}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          {tt('city')}
          <input className={field} value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
        </label>
        <label className="flex items-center gap-3">
          <Avatar name={form.name} src={logoPreview ?? logo} className="h-16 w-16" />
          <span>
            {tt('logo')}
            <input type="file" accept="image/png,image/jpeg,image/webp" className="mt-1 block text-[14px]" onChange={(e) => take(e.target.files?.[0] ?? null, setLogoFile, setLogoPreview)} />
          </span>
        </label>
        <label className="flex items-center gap-3">
          <Avatar name={owner} src={photoPreview ?? photo} className="h-16 w-16" />
          <span>
            {tt('ownerPhoto')}
            <input type="file" accept="image/png,image/jpeg,image/webp" className="mt-1 block text-[14px]" onChange={(e) => take(e.target.files?.[0] ?? null, setPhotoFile, setPhotoPreview)} />
          </span>
        </label>
      </section>
      <Button type="submit" busy={save.isPending}>
        {tt('saveSettings')}
      </Button>
    </form>
  );
}
