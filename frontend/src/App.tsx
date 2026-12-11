import { useQuery } from '@tanstack/react-query';
import { http } from './api/client';

export function App() {
  const health = useQuery({ queryKey: ['health'], queryFn: () => http.get<{ ok: boolean }>('/health') });
  return (
    <div className="mx-auto min-h-dvh max-w-[480px] bg-cotton">
      <div className="ajrak-band" />
      <main className="p-5">
        <h1 className="text-2xl font-semibold text-indigo">SkillPilot</h1>
        <p className="text-muted">API: {health.isLoading ? '…' : health.data?.ok ? 'connected' : 'not reachable'}</p>
      </main>
    </div>
  );
}
