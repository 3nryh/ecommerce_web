import { useEffect, useState } from 'react';
import { AlertTriangle, Trash2, X } from 'lucide-react';
import { api } from '../../lib/api';
import { useUi } from '../../store/ui';
import { useMe } from '../../hooks/useMe';

type Member = {
  id: string;
  name: string;
  email: string;
  role: string;
  status: string;
  createdAt: string;
  suspendedUntil: string | null;
  suspensionReason: string | null;
};

export function AdminMembers() {
  const { data: me, isLoading } = useMe();
  if (isLoading) return <div className="py-16 text-center">Loading…</div>;
  if (!me) return <div className="py-16 text-center">Access denied.</div>;
  const [users, setUsers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState('');
  const [saving, setSaving] = useState<{ role: { [id: string]: boolean }; suspend: { [id: string]: boolean }; delete: { [id: string]: boolean }; message: { [id: string]: boolean } }>({ role: {}, suspend: {}, delete: {}, message: {} });
  const [suspendOpen, setSuspendOpen] = useState<Member | null>(null);
  const [messageOpen, setMessageOpen] = useState<Member | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [suspendDraft, setSuspendDraft] = useState<{ duration: '24h' | '3d' | '7d' | '30d' | 'indefinite'; reason: string }>({ duration: '24h', reason: '' });
  const [messageDraft, setMessageDraft] = useState('');
  const notify = useUi((s) => s.notify);
  const [actionError, setActionError] = useState<string | null>(null);

  const dismissActionError = () => setActionError(null);

  const setSavingFlag = (key: 'role' | 'suspend' | 'delete' | 'message', id: string | null, value: boolean) => {
    setSaving((prev) => {
      const next = { ...prev, [key]: { ...prev[key] } };
      if (id === null) next[key] = {};
      else if (value) next[key][id] = true;
      else { const n = { ...next[key] }; delete n[id]; next[key] = n; }
      return next;
    });
  };

  const loadUsers = async () => {
    try {
      setError(null);
      const res = await api.admin.members.$get();
      if (res.ok) { setUsers(await res.json()); } else { setError('Failed to load members.'); }
    } catch { setError('Failed to load members.'); } finally { setLoading(false); }
  };

  useEffect(() => { void loadUsers(); }, []);

  const filtered = users.filter((u) => u.name.toLowerCase().includes(q.toLowerCase()) || u.email.toLowerCase().includes(q.toLowerCase()));

  const isSelf = (u: Member) => u.id === me.id;

  const formatError = (err: unknown, fallback: string) => {
    if (err instanceof Error) return err.message;
    if (typeof err === 'string') return err;
    if (err && typeof err === 'object') {
      const e = err as Record<string, unknown>;
      if (typeof e.error === 'string') return e.error;
      if (typeof e.message === 'string') return e.message;
      return JSON.stringify(e);
    }
    return fallback;
  };

  const suspendedUntilLabel = (u: Member) => {
    if (!u.suspendedUntil) return 'Suspended (indefinite)';
    return `Suspended until ${new Date(u.suspendedUntil).toLocaleString()}`;
  };

  const isActiveSuspension = (u: Member) =>
    u.status === 'suspended' && (!u.suspendedUntil || new Date(u.suspendedUntil).getTime() > Date.now());

  const toggleRole = async (u: Member) => {
    if (isSelf(u)) return;
    const newRole = u.role === 'admin' ? 'customer' : 'admin';
    setSavingFlag('role', u.id, true);
    try {
      const res = await api.admin.members[':id'].role.$patch({ param: { id: u.id }, json: { role: newRole } });
      if (res.ok) {
        setUsers(users.map((x) => (x.id === u.id ? { ...x, role: newRole } : x)));
        notify(`Role updated to ${newRole}`);
      } else {
        const err = (await res.json().catch(() => ({})) as { error?: string });
        setActionError(formatError(err.error, `Role update failed (${res.status})`));
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Role update failed';
      setActionError(message);
    } finally { setSavingFlag('role', u.id, false); }
  };

  const openSuspend = (u: Member) => {
    setSuspendDraft({ duration: '24h', reason: '' });
    setSuspendOpen(u);
  };

  const computeSuspendedUntil = (duration: string) => {
    if (duration === 'indefinite') return 'indefinite';
    const now = Date.now();
    const mult = { '24h': 24, '3d': 72, '7d': 168, '30d': 720 }[duration] ?? 24;
    return new Date(now + mult * 60 * 60 * 1000).toISOString();
  };

  const submitSuspend = async () => {
    const u = suspendOpen;
    if (!u) return;
    setSavingFlag('suspend', u.id, true);
    try {
      const until = computeSuspendedUntil(suspendDraft.duration);
      const res = await api.admin.members[':id'].suspend.$patch({
        param: { id: u.id },
        json: { suspendedUntil: until, suspensionReason: suspendDraft.reason.trim() || null },
      });
      if (res.ok) {
        await loadUsers();
        setSuspendOpen(null);
        notify(isActiveSuspension(u) ? 'Suspension lifted' : 'Member suspended');
      } else {
        const err = (await res.json().catch(() => ({})) as { error?: string });
        setActionError(formatError(err.error, `Suspend failed (${res.status})`));
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Suspend failed';
      setActionError(message);
    } finally { setSavingFlag('suspend', u.id, false); }
  };

  const openMessage = (u: Member) => {
    setMessageDraft('');
    setMessageOpen(u);
  };

  const submitMessage = async () => {
    const u = messageOpen;
    if (!u || !messageDraft.trim()) return;
    setSavingFlag('message', u.id, true);
    try {
      const res = await api.admin.members[':id'].message.$post({ param: { id: u.id }, json: { body: messageDraft.trim() } });
      if (res.ok) {
        setMessageOpen(null);
        setMessageDraft('');
        notify(`Message sent to ${u.name}`);
      } else {
        const err = (await res.json().catch(() => ({})) as { error?: string });
        setActionError(formatError(err.error, `Send failed (${res.status})`));
      }
    } finally { setSavingFlag('message', u.id, false); }
  };

  const requestDelete = (u: Member) => {
    if (isSelf(u)) return;
    setDeleteConfirmId(u.id);
  };

  const executeDelete = async () => {
    const id = deleteConfirmId;
    if (!id) return;
    setSavingFlag('delete', id, true);
    try {
      const res = await api.admin.members[':id'].$delete({ param: { id } });
      if (res.ok) {
        setUsers(users.filter((x) => x.id !== id));
        setDeleteConfirmId(null);
        notify('Account deleted');
      } else {
        const err = (await res.json().catch(() => ({})) as { error?: string });
        setActionError(formatError(err.error, `Delete failed (${res.status})`));
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Delete failed';
      setActionError(message);
    } finally { setSavingFlag('delete', id, false); }
  };

  const actionButtons = (u: Member) => {
    if (isSelf(u)) {
      return [<span key="self" className="text-[10px] font-bold text-slate-500 uppercase tracking-wide">You</span>];
    }
    const btn = (label: string, onClick: () => void, disabled: boolean, color: string) => (
      <button key={label} onClick={onClick} disabled={disabled} className={`h-8 px-2 !text-[11px] font-semibold rounded-lg whitespace-nowrap flex items-center justify-center gap-1 border md:px-3 md:py-1.5 md:text-xs md:flex-row md:justify-center ${color}`}>
        {label}
      </button>
    );
    const message = btn('Message', () => openMessage(u), saving.message[u.id], 'border border-slate-200 bg-white text-[#0b1320] hover:bg-slate-50 transition-colors');
    const suspend = isActiveSuspension(u)
      ? btn('Unsuspend', () => toggleSuspend(u), saving.suspend[u.id], 'border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 transition-colors')
      : btn('Suspend', () => openSuspend(u), saving.suspend[u.id], 'border border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100 transition-colors');
    const role = btn(u.role === 'admin' ? 'Revoke' : 'Make Admin', () => toggleRole(u), saving.role[u.id], u.role === 'admin' ? 'border border-red-200 bg-red-50 text-red-600 hover:bg-red-100' : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50');
    const del = (
      <button key="delete" onClick={() => requestDelete(u)} disabled={saving.delete[u.id]} className="w-8 h-8 shrink-0 rounded-md flex items-center justify-center border-none text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors" title="Delete member">
        <Trash2 className="w-4 h-4" />
      </button>
    );
    return [message, suspend, role, del];
  };

  const toggleSuspend = (u: Member) => {
    if (isActiveSuspension(u)) {
      setSavingFlag('suspend', u.id, true);
      api.admin.members[':id'].suspend.$patch({ param: { id: u.id }, json: { suspendedUntil: null, suspensionReason: null } })
        .then(async (res) => {
          if (res.ok) { await loadUsers(); notify('Suspension lifted'); }
          else {
            const err = (await res.json().catch(() => ({})) as { error?: string });
            setActionError(formatError(err.error, `Unsuspend failed (${res.status})`));
          }
        })
        .catch((err) => setActionError(formatError(err, 'Unsuspend failed')))
        .finally(() => setSavingFlag('suspend', u.id, false));
    } else {
      openSuspend(u);
    }
  };

  if (loading) return <div className="py-16 text-center"><span className="loading-spinner" /></div>;
  if (error) return <div className="py-16 text-center">{error}</div>;

  const actionAlert = actionError ? (
    <div className="mb-4 flex items-center gap-3 rounded-lg border border-red-200 bg-red-50 p-3 animate-in fade-in slide-in-from-top-2 duration-200">
      <div className="flex-shrink-0"><AlertTriangle className="h-5 w-5 text-red-600" /></div>
      <div className="flex-1">
        <p className="font-bold text-[#0b1320] text-sm">Action failed</p>
        <p className="text-xs text-red-700">{actionError}</p>
      </div>
      <button onClick={dismissActionError} className="rounded-md p-1.5 text-red-500 hover:bg-red-100 transition-colors" aria-label="Dismiss">
        <X className="h-4 w-4" />
      </button>
    </div>
  ) : null;

  const roleChip = (u: Member) => (
    <span className={`rounded-full px-2 py-0.5 text-xs font-bold border ${u.role === 'admin' ? 'bg-amber-50 text-amber-700 border-amber-200' : 'bg-white text-slate-500 border-slate-200'}`}>{u.role}</span>
  );

  const suspendedBadge = (u: Member) => {
    if (!isActiveSuspension(u)) return null;
    return (
      <span className="ml-2 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-bold border border-red-200 bg-red-50 text-red-700" title={u.suspensionReason || undefined}>
        {suspendedUntilLabel(u)}
      </span>
    );
  };

  const memberRow = (u: Member) => (
    <tr key={u.id} className="border-b group hover:bg-slate-50">
      <td className="p-3 font-bold">{u.name}</td>
      <td className="p-3">{u.email}</td>
      <td className="p-3">{roleChip(u)}{suspendedBadge(u)}</td>
      <td className="p-3 text-slate-500">{new Date(u.createdAt).toLocaleDateString()}</td>
      <td className="p-3 min-w-[260px]">
        <div className="flex items-center flex-nowrap gap-1.5">{actionButtons(u)}</div>
      </td>
    </tr>
  );

  const memberCard = (u: Member) => (
    <div key={u.id} className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
      <div className="flex flex-col gap-1">
        <p className="font-bold text-[#0b1320] text-sm">{u.name}</p>
        <p className="text-xs text-slate-500">{u.email}</p>
        <div className="flex items-center gap-1.5">
          {roleChip(u)}{suspendedBadge(u)}
        </div>
        <p className="text-xs text-slate-500">Joined {new Date(u.createdAt).toLocaleDateString()}</p>
      </div>
      <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100">{actionButtons(u)}</div>
    </div>
  );

  return (
    <div className="space-y-5">
      {actionAlert}
      <div className="flex gap-4">
        <div className="flex-1 min-w-[200px]">
          <input placeholder="Search members by name or email..." value={q} onChange={(e) => setQ(e.target.value)} className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2 sm:p-3" />
        </div>
        <span className="self-baseline text-xs font-bold text-slate-500">{filtered.length} member(s)</span>
      </div>

      <div className="md:block hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-slate-500">
                <th className="p-3 text-left">Member</th>
                <th className="p-3 text-left">Email</th>
                <th className="p-3 text-left">Role</th>
                <th className="p-3 text-left">Joined</th>
                <th className="p-3 text-left min-w-[260px]">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(memberRow)}
            </tbody>
          </table>
        </div>
        {filtered.length === 0 && <p className="py-8 text-center text-slate-500">No members found.</p>}
      </div>

      <div className="md:hidden space-y-3">
        {filtered.map(memberCard)}
        {filtered.length === 0 && <p className="py-8 text-center text-slate-500">No members found.</p>}
      </div>

      {suspendOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4" onClick={() => setSuspendOpen(null)}>
          <div className="bg-white rounded-3xl shadow-2xl overflow-hidden max-w-md w-full" onClick={(e) => e.stopPropagation()}>
            <div className="p-5 border-b border-slate-200 flex items-center justify-between">
              <h2 className="font-black text-[#0b1320]">{suspendOpen.status === 'suspended' ? 'Unsuspend Member' : 'Suspend Member'}</h2>
              <button onClick={() => setSuspendOpen(null)} className="p-1 hover:bg-white rounded-full"><X className="h-5 w-5" /></button>
            </div>
            <div className="p-6 space-y-5">
              <p className="text-sm text-slate-500">{suspendOpen.name} ({suspendOpen.email})</p>
              {suspendOpen.status === 'suspended' ? <p className="text-xs text-emerald-600 font-medium">Currently suspended — clicking unsuspend will clear it.</p> : null}
              {suspendOpen.status !== 'suspended' ? (
                <>
                  <p className="text-sm font-bold text-[#0b1320] mb-2">Duration</p>
                  <div className="flex flex-wrap gap-2">
                    {(['24h', '3d', '7d', '30d', 'indefinite'] as const).map((d) => {
                      const label = d === 'indefinite' ? 'Indefinite' : d === '24h' ? '24 Hours' : d === '3d' ? '3 Days' : d === '7d' ? '7 Days' : '30 Days';
                      const active = suspendDraft.duration === d;
                      return (
                        <button
                          key={d}
                          onClick={() => setSuspendDraft({ ...suspendDraft, duration: d })}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors ${active ? 'bg-amber-100 text-amber-700 border-amber-300' : 'bg-slate-50 text-slate-500 border-slate-200 hover:bg-white'}`}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-[#0b1320] mb-1">Reason (optional)</label>
                    <textarea value={suspendDraft.reason} onChange={(e) => setSuspendDraft({ ...suspendDraft, reason: e.target.value })} rows={3} className="w-full rounded-xl border border-slate-200 p-2" placeholder="Why is this member being suspended?" />
                  </div>
                </>
              ) : null}
              <div className="mt-4 flex justify-end gap-2">
                <button onClick={() => setSuspendOpen(null)} className="px-4 py-2 rounded-lg text-slate-500 font-semibold hover:bg-white">Cancel</button>
                <button onClick={submitSuspend} disabled={saving.suspend[suspendOpen.id]}
                  className={`px-5 py-2 rounded-lg font-bold text-white transition-colors disabled:opacity-50 ${suspendOpen.status === 'suspended' ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-[#e5b93b] text-[#0b1320] hover:bg-[#d4a72c]'}`}>
                  {saving.suspend[suspendOpen.id] ? 'Saving…' : suspendOpen.status === 'suspended' ? 'Unsuspend' : 'Suspend Member'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {messageOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4" onClick={() => setMessageOpen(null)}>
          <div className="bg-white rounded-3xl shadow-2xl overflow-hidden max-w-md w-full" onClick={(e) => e.stopPropagation()}>
            <div className="p-5 border-b border-slate-200 flex items-center justify-between">
              <h2 className="font-black text-[#0b1320]">Send Message</h2>
              <button onClick={() => setMessageOpen(null)} className="p-1 hover:bg-white rounded-full"><X className="h-5 w-5" /></button>
            </div>
            <div className="p-6 space-y-4">
              <p className="text-sm text-slate-500">Message to <span className="font-bold text-[#0b1320]">{messageOpen.name}</span> ({messageOpen.email}). It will appear in their inbox.</p>
              <textarea value={messageDraft} onChange={(e) => setMessageDraft(e.target.value)} rows={5} className="w-full rounded-xl border border-slate-200 p-2" placeholder="Type your message…" />
              <div className="mt-4 flex justify-end gap-2">
                <button onClick={() => setMessageOpen(null)} className="px-4 py-2 rounded-lg text-slate-500 font-semibold hover:bg-white">Cancel</button>
                <button onClick={submitMessage} disabled={saving.message[messageOpen.id] || !messageDraft.trim()} className="px-5 py-2 rounded-lg bg-[#e5b93b] text-[#0b1320] font-bold hover:bg-[#d4a72c] disabled:opacity-50">Send</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {deleteConfirmId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4" onClick={() => setDeleteConfirmId(null)}>
          <div className="bg-white rounded-3xl shadow-2xl p-6 max-w-md w-full" onClick={(e) => e.stopPropagation()}>
            <h2 className="font-black text-[#0b1320] mb-2">Delete Account?</h2>
            <p className="text-sm text-slate-500 mb-6">Are you sure you want to permanently delete this member's account? This cannot be undone.</p>
            <div className="flex justify-end gap-2">
              <button onClick={() => setDeleteConfirmId(null)} className="px-4 py-2 rounded-lg text-slate-500 font-semibold hover:bg-white">Cancel</button>
              <button onClick={executeDelete} disabled={saving.delete[deleteConfirmId]} className="px-5 py-2 rounded-lg bg-red-600 text-white font-bold hover:bg-red-700 disabled:opacity-50">
                {saving.delete[deleteConfirmId] ? 'Deleting…' : 'Delete Account'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
