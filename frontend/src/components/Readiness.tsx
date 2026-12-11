import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../api/endpoints';
import type { Readiness } from '../api/types';
import { typeLabel } from '../i18n/present';
import { Button, useToast } from './ui';
import { useT } from '../prefs';

const LABEL: Record<Readiness, { key: 'inTraining' | 'suggestedReady' | 'readyConfirmed' | 'needsMore'; cls: string }> = {
  in_training: { key: 'inTraining', cls: 'bg-cotton text-muted border-line' },
  suggested_ready: { key: 'suggestedReady', cls: 'bg-haldi-soft text-[#7a5306] border-haldi' },
  ready: { key: 'readyConfirmed', cls: 'bg-mehndi-soft text-mehndi border-mehndi/40' },
  needs_more_training: { key: 'needsMore', cls: 'bg-lal-soft text-lal border-lal/30' },
};

export function ReadinessBadge({ status }: { status: Readiness }) {
  const tt = useT();
  const l = LABEL[status];
  return <span className={`inline-block rounded-full border px-2.5 py-0.5 text-[13px] font-semibold ${l.cls}`}>{tt(l.key)}</span>;
}

/** Human-in-the-loop: the AI only suggests; these buttons are the only way to set the final status. */
export function ConfirmReadiness({ employeeId, name, status }: { employeeId: string; name: string; status: Readiness }) {
  const qc = useQueryClient();
  const toast = useToast();
  const tt = useT();
  const m = useMutation({
    mutationFn: (s: 'ready' | 'needs_more_training') => api.confirmReadiness(employeeId, s),
    onSuccess: (_r, s) => {
      qc.invalidateQueries({ queryKey: ['employees'] });
      qc.invalidateQueries({ queryKey: ['overview'] });
      qc.invalidateQueries({ queryKey: ['progress', employeeId] });
      toast(s === 'ready' ? tt('toastReady', { name }) : tt('toastMore', { name }));
    },
    onError: (e) => toast((e as Error).message, 'error'),
  });
  return (
    <div className="grid grid-cols-2 gap-2">
      <Button variant="success" onClick={() => m.mutate('ready')} busy={m.isPending && m.variables === 'ready'} disabled={status === 'ready'}>
        {tt('confirmReady')}
      </Button>
      <Button variant="secondary" onClick={() => m.mutate('needs_more_training')} busy={m.isPending && m.variables === 'needs_more_training'} disabled={status === 'needs_more_training'}>
        {tt('needsMoreBtn')}
      </Button>
    </div>
  );
}

export const topicLabel = (topic: string, lang: 'en' | 'ur') => typeLabel(topic, lang);
