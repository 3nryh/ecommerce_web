import { useCallback, useEffect, useState } from 'react';
import { api } from '../../lib/api';

type ErrorLog = {
  id: string;
  fingerprint: string;
  source: string;
  page: string | null;
  action: string | null;
  errorMessage: string;
  statusCode: number | null;
  device: string | null;
  userId: string | null;
  count: number;
  resolved: boolean;
  firstSeenAt: string;
  lastSeenAt: string;
};

export function AdminErrorLog() {
  const [logs, setLogs] = useState<ErrorLog[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'unresolved' | 'resolved'>('unresolved');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const resolved = filter === 'all' ? undefined : filter === 'resolved';
      const url = `/admin/errors${resolved !== undefined ? `?resolved=${resolved}` : ''}`;
      const response = await fetch(`${(window as any).__API_URL__ ?? ''}${url}`, { credentials: 'include' });
      // Use hono client instead:
      const r = await api.admin.errors.$get({ query: resolved !== undefined ? { resolved: String(resolved) } : {} });
      if (!r.ok) throw new Error('Unable to load error logs');
      setLogs((await r.json()) as ErrorLog[]);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load');
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => { load(); }, [load]);

  const resolve = async (id: string) => {
    try {
      const r = await api.admin.errors[':id'].resolve.$patch({ param: { id } } as any);
      if (!r.ok) throw new Error('Failed to resolve');
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed');
    }
  };

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-navy">Error Log</h1>
        <div className="flex gap-2">
          {(['all', 'unresolved', 'resolved'] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-3 py-1 rounded text-sm ${filter === f ? 'bg-navy text-white' : 'bg-slate-100 text-slate-700'}`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>
      {error && <div className="text-red-600 text-sm">{error}</div>}
      {loading ? (
        <div className="text-slate-500">Loading...</div>
      ) : logs.length === 0 ? (
        <div className="text-slate-500">No error logs.</div>
      ) : (
        <div className="space-y-3">
          {logs.map((log) => (
            <div key={log.id} className={`border rounded p-4 ${log.resolved ? 'opacity-60 bg-slate-50' : 'bg-white'}`}>
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-bold uppercase tracking-widest text-slate-500">{log.source}</span>
                    {log.statusCode ? <span className="text-xs font-bold text-red-600">HTTP {log.statusCode}</span> : null}
                    <span className="text-xs text-slate-400">×{log.count}</span>
                    {log.resolved ? <span className="text-xs font-bold text-emerald-600">Resolved</span> : null}
                  </div>
                  <div className="mt-1 text-sm font-semibold text-navy break-words">{log.errorMessage}</div>
                  <div className="mt-1 text-xs text-slate-500">
                    {log.page ?? '—'} · {log.action ?? '—'} · {new Date(log.lastSeenAt).toLocaleString()}
                  </div>
                  {log.device ? <div className="mt-1 text-xs text-slate-400 truncate">{log.device}</div> : null}
                </div>
                {!log.resolved && (
                  <button onClick={() => resolve(log.id)} className="shrink-0 px-3 py-1 text-sm rounded bg-emerald-600 text-white hover:bg-emerald-700">
                    Mark resolved
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
