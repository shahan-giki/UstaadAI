import { useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../api/endpoints';
import type { Policy } from '../../api/types';
import { Button, EmptyState, ErrorNote, SampleDataBadge, Spinner, useToast } from '../../components/ui';

export default function Policies() {
  const qc = useQueryClient();
  const toast = useToast();
  const policies = useQuery({ queryKey: ['policies'], queryFn: api.policies });
  const [mode, setMode] = useState<'type' | 'upload'>('type');
  const [title, setTitle] = useState('');
  const [text, setText] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);

  const onSaved = (p: Policy) => {
    qc.invalidateQueries({ queryKey: ['policies'] });
    toast(`Policy saved: ${p.chunk_count} sections ready for training`);
    setTitle('');
    setText('');
    setFile(null);
    if (fileRef.current) fileRef.current.value = '';
  };

  const add = useMutation({ mutationFn: () => api.addPolicy(title, text), onSuccess: ({ policy }) => onSaved(policy) });
  const uploadM = useMutation({ mutationFn: () => api.uploadPolicy(file!, title), onSuccess: ({ policy }) => onSaved(policy) });
  const del = useMutation({
    mutationFn: api.deletePolicy,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['policies'] });
      toast('Policy deleted');
    },
    onError: (e) => toast((e as Error).message, 'error'),
  });

  const busy = add.isPending || uploadM.isPending;

  return (
    <div className="space-y-6">
      <section>
        <h1 className="text-[24px] font-bold text-ink">Dukaan ki policies</h1>
        <p className="text-muted">SkillPilot sirf inhi qawaid par training aur scoring karta hai. Jo yahan nahi likha, AI us par faisla nahi karega.</p>
      </section>

      <section className="rounded-2xl border border-line bg-white p-4">
        <div role="tablist" className="mb-4 grid grid-cols-2 rounded-xl bg-cotton p-1">
          {(['type', 'upload'] as const).map((m) => (
            <button
              key={m}
              role="tab"
              aria-selected={mode === m}
              onClick={() => setMode(m)}
              className={`min-h-11 rounded-lg text-[15px] font-semibold ${mode === m ? 'bg-white text-indigo shadow-sm' : 'text-muted'}`}
            >
              {m === 'type' ? 'Likh kar' : 'PDF / TXT upload'}
            </button>
          ))}
        </div>
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            mode === 'type' ? add.mutate() : uploadM.mutate();
          }}
        >
          <label className="block">
            <span className="text-[15px] text-muted">Title</span>
            <input className="mt-1 min-h-12 w-full rounded-xl border border-line px-3" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Eid sale rules" required={mode === 'type'} />
          </label>
          {mode === 'type' ? (
            <label className="block">
              <span className="text-[15px] text-muted">Policy text (English, Roman Urdu ya Urdu)</span>
              <textarea
                className="mt-1 min-h-40 w-full rounded-xl border border-line p-3 text-[16px]"
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder={'1. Returns\nExchange sirf 7 din ke andar, bill ke saath…'}
                required
                minLength={20}
              />
            </label>
          ) : (
            <label className="block">
              <span className="text-[15px] text-muted">File (max 5 MB)</span>
              <input ref={fileRef} type="file" accept=".pdf,.txt,application/pdf,text/plain" onChange={(e) => setFile(e.target.files?.[0] ?? null)} className="mt-1 block w-full text-[15px] file:mr-3 file:min-h-11 file:rounded-lg file:border-0 file:bg-indigo-soft file:px-4 file:font-semibold file:text-indigo" required />
            </label>
          )}
          <ErrorNote error={add.error || uploadM.error} />
          <Button type="submit" className="w-full" busy={busy}>
            {busy ? 'Saving and reading the policy…' : 'Save policy'}
          </Button>
        </form>
      </section>

      <section className="space-y-3">
        <h2 className="text-[19px] font-semibold">Saved policies</h2>
        {policies.isLoading && <Spinner />}
        <ErrorNote error={policies.error} />
        {policies.data?.policies.length === 0 && <EmptyState title="Abhi koi policy nahi">Upar apni dukaan ka pehla qaida likhein — returns, discount ya greeting.</EmptyState>}
        {policies.data?.policies.map((p) => (
          <PolicyItem key={p.id} p={p} onDelete={() => confirm(`Delete "${p.title}"?`) && del.mutate(p.id)} />
        ))}
      </section>
    </div>
  );
}

function PolicyItem({ p, onDelete }: { p: Policy; onDelete: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <article className="rounded-2xl border border-line bg-white p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-semibold leading-snug">{p.title}</h3>
          <p className="text-[14px] text-muted">
            {p.chunk_count} sections · {p.source === 'upload' ? 'Uploaded file' : 'Typed'} · {new Date(p.created_at).toLocaleDateString()}
          </p>
          {p.is_sample && <SampleDataBadge className="mt-2" />}
        </div>
        <button onClick={onDelete} className="min-h-11 shrink-0 rounded-lg px-3 text-[15px] text-lal hover:bg-lal-soft">
          Delete
        </button>
      </div>
      <button onClick={() => setOpen((o) => !o)} className="mt-2 min-h-11 text-[15px] font-semibold text-indigo" aria-expanded={open}>
        {open ? 'Hide text' : 'Show text'}
      </button>
      {open && <pre className="mt-2 max-h-80 overflow-auto whitespace-pre-wrap rounded-xl bg-cotton p-3 font-sans text-[15px]">{p.raw_text}</pre>}
    </article>
  );
}
