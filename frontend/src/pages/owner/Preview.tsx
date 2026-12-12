import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../api/endpoints';
import { StaffWaiting } from '../../components/StaffWaiting';
import { Spinner } from '../../components/ui';
import { scenarioHeading } from '../../i18n/present';
import { staffFloor } from '../../portal';
import { useT, useUiLang } from '../../prefs';

/** Owner looks at the staff floor without changing their session. Approved scenarios are what staff can open. */
export default function StaffPreview() {
  const tt = useT();
  const lang = useUiLang();
  const qc = useQueryClient();
  const list = useQuery({ queryKey: ['scenarios'], queryFn: () => api.scenarios() });
  const business = useQuery({ queryKey: ['business'], queryFn: api.business });
  const published = (list.data?.scenarios ?? []).filter((s) => s.status === 'approved' && s.type !== 'english_conversation');
  const floor = staffFloor(list.data ? published.length : 1);
  const manager = business.data?.business.owner_name || business.data?.business.name || '';

  if (list.isLoading) return <Spinner label={tt('loading')} />;
  if (floor.kind === 'waiting') {
    return <StaffWaiting manager={manager} busy={list.isFetching} onRefresh={() => qc.invalidateQueries({ queryKey: ['scenarios'] })} />;
  }
  return (
    <section className="space-y-3">
      <h1 className="text-[22px] font-semibold">{tt('previewReady')}</h1>
      <ul className="divide-y divide-line border-y border-line">
        {published.map((s) => (
          <li key={s.id} className="py-3 font-medium">
            {scenarioHeading(s, lang)}
          </li>
        ))}
      </ul>
    </section>
  );
}
