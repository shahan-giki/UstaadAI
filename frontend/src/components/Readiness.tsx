import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../api/endpoints';
import type { Readiness } from '../api/types';
import { Button, useToast } from './ui';

const LABEL: Record<Readiness, { text: string; cls: string }> = {
  in_training: { text: 'In training', cls: 'bg-cotton text-muted border-line' },
  suggested_ready: { text: 'AI suggests: Ready', cls: 'bg-haldi-soft text-[#7a5306] border-haldi' },
  ready: { text: 'Ready — confirmed by owner', cls: 'bg-mehndi-soft text-mehndi border-mehndi/40' },
  needs_more_training: { text: 'Needs more training', cls: 'bg-lal-soft text-lal border-lal/30' },
};

export function ReadinessBadge({ status }: { status: Readiness }) {
  const l = LABEL[status];
  return <span className={`inline-block rounded-full border px-2.5 py-0.5 text-[13px] font-semibold ${l.cls}`}>{l.text}</span>;
}

/** Human-in-the-loop: the AI only suggests; these buttons are the only way to set the final status. */
export function ConfirmReadiness({ employeeId, name, status }: { employeeId: string; name: string; status: Readiness }) {
  const qc = useQueryClient();
  const toast = useToast();
  const m = useMutation({
    mutationFn: (s: 'ready' | 'needs_more_training') => api.confirmReadiness(employeeId, s),
    onSuccess: (_r, s) => {
      qc.invalidateQueries({ queryKey: ['employees'] });
      qc.invalidateQueries({ queryKey: ['overview'] });
      qc.invalidateQueries({ queryKey: ['progress', employeeId] });
      toast(s === 'ready' ? `${name} confirmed ready` : `${name} marked: needs more training`);
    },
    onError: (e) => toast((e as Error).message, 'error'),
  });
  return (
    <div className="grid grid-cols-2 gap-2">
      <Button variant="success" onClick={() => m.mutate('ready')} busy={m.isPending && m.variables === 'ready'} disabled={status === 'ready'}>
        Confirm Ready
      </Button>
      <Button variant="secondary" onClick={() => m.mutate('needs_more_training')} busy={m.isPending && m.variables === 'needs_more_training'} disabled={status === 'needs_more_training'}>
        Needs more training
      </Button>
    </div>
  );
}

export const topicLabel = (t: string) => t.replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase());
