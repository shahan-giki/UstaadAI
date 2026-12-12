import { useLogout } from '../auth';
import { Button } from './ui';
import { useT } from '../prefs';

/** What a staff member sees when the shop has not published any practice. The header stays outside this card. */
export function StaffWaiting({ manager, onRefresh, busy }: { manager: string; onRefresh: () => void; busy: boolean }) {
  const tt = useT();
  const logout = useLogout();
  return (
    <section className="mx-auto max-w-xl rounded-2xl border border-line bg-surface shadow-[0_1px_2px_rgba(14,16,36,0.04)] px-6 py-8 text-center">
      <h1 className="text-[22px] font-semibold">{tt('staffWaitingTitle')}</h1>
      <p className="mt-2 text-[16px] text-muted">{tt('staffWaitingBody', { manager })}</p>
      <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
        <Button type="button" onClick={onRefresh} busy={busy}>
          {tt('refreshScenarios')}
        </Button>
        <Button type="button" variant="secondary" onClick={() => logout.mutate()} busy={logout.isPending}>
          {tt('logoutSwitch')}
        </Button>
      </div>
    </section>
  );
}
