import { useCallback, useEffect, useState } from 'react';
import { api } from '../../lib/api';
import { Spinner } from '../../components/ui/Spinner';
import { Search, RefreshCw, Copy, Check, X, AlertTriangle } from 'lucide-react';

const PLACEHOLDER =
  'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="80" height="80"%3E%3Crect fill="%23e2e8f0" width="80" height="80"/%3E%3C/svg%3E';

type Order = {
  id: string;
  userId: string;
  status: string;
  totalKobo: number;
  shipping: unknown;
  note: string | null;
  createdAt: string;
  updatedAt: string;
  itemCount: number;
};

type OrderDetail = {
  order: Omit<Order, 'itemCount'>;
  items: { id: string; productId: string | null; title: string; unitPriceKobo: number; quantity: number; media: { images: string[] } | null }[];
  customer: { id: string; name: string; email: string } | null;
};

type Product = { id: string; slug: string; isActive: boolean };
type Member = { id: string; name?: string | null; email?: string | null };

const ALL_STATUSES = ['pending', 'paid', 'shipped', 'delivered', 'failed'] as const;
const STATUS_FILTERS = ['all', ...ALL_STATUSES] as const;

const dotClass = (s: string) => {
  switch (s) {
    case 'pending': return 'bg-amber-500';
    case 'paid': return 'bg-emerald-500';
    case 'shipped': return 'bg-blue-500';
    case 'delivered': return 'bg-green-500';
    case 'failed': return 'bg-rose-500';
    default: return 'bg-slate-400';
  }
};

const label = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const naira = (kobo: number) => `₦${(kobo / 100).toLocaleString()}`;
const fmtDate = (v: string) => new Date(v).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });

export function AdminOrders() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [toast, setToast] = useState<string | null>(null);
  const [detail, setDetail] = useState<OrderDetail | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [pending, setPending] = useState<{ id: string; status: string } | null>(null);
  const [reason, setReason] = useState('');
  const [confirmError, setConfirmError] = useState<string | null>(null);

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true); else setLoading(true);
    try {
      const response = await api.admin.orders.$get();
      if (!response.ok) throw new Error('Failed to load orders');
      const data = (await response.json()) as Order[];
      setOrders(data);
      setError(null);
    } catch {
      if (!isRefresh) setError('Failed to load orders. Please retry.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  useEffect(() => {
    const iv = setInterval(() => void load(true), 30000);
    const onFocus = () => void load(true);
    window.addEventListener('focus', onFocus);
    return () => { clearInterval(iv); window.removeEventListener('focus', onFocus); };
  }, [load]);

  useEffect(() => {
    (async () => {
      try {
        const r = await api.admin.members.$get();
        if (r.ok) setMembers(await r.json());
      } catch { /* silent */ }
    })();
  }, []);

  const customerOf = (userId: string) => members.find((m) => m.id === userId);

  async function applyStatus() {
    if (!pending) return;
    const current = orders.find((o) => o.id === pending.id);
    const blocked = pending.status === 'paid' && current && current.status === 'failed';
    if (blocked && !reason.trim()) {
      setConfirmError('A recorded admin reason is required to mark a Failed order as Paid.');
      return;
    }
    const res = await api.admin.orders[':id'].status.$patch({
      param: { id: pending.id },
      json: { status: pending.status as 'pending' | 'paid' | 'shipped' | 'delivered' | 'failed' },
    });
    if (!res.ok) {
      setConfirmError('Failed to update status. Please try again.');
      return;
    }
    setPending(null);
    setReason('');
    setConfirmError(null);
    await load(true);
    setToast(`Order #${pending.id.slice(0, 8)} updated to ${label(pending.status)}`);
    setTimeout(() => setToast(null), 3000);
  }

  async function openDetail(id: string) {
    try {
      const res = await api.admin.orders[':id'].$get({ param: { id } });
      if (res.ok) setDetail(await res.json());
      const pRes = await api.admin.products.$get();
      if (pRes.ok) {
        const pj = (await pRes.json()) as { products?: Product[] };
        setProducts(pj.products ?? []);
      }
    } catch {
      setDetail(null);
    }
  }

  function copyId(id: string) {
    navigator.clipboard?.writeText(id);
    setCopied(id);
    setTimeout(() => setCopied(null), 1500);
  }

  const filtered = orders.filter((o) => {
    if (statusFilter !== 'all' && o.status !== statusFilter) return false;
    if (search.trim() && !o.id.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const paidOrders = orders.filter((o) => o.status === 'paid' || o.status === 'shipped' || o.status === 'delivered');
  const revenue = paidOrders.reduce((s, o) => s + o.totalKobo, 0);
  const pendingCount = orders.filter((o) => o.status === 'pending').length;
  const inDelivery = orders.filter((o) => o.status === 'shipped').length;
  const delivered = orders.filter((o) => o.status === 'delivered').length;

  if (loading) return <Spinner />;

  return (
    <div className="mx-auto w-full max-w-[1280px] space-y-6 p-4 sm:p-6 lg:p-8">
      {toast && <div className="fixed top-4 right-4 z-50 rounded-xl bg-[#0b1320] text-white px-4 py-2 text-sm shadow-lg">{toast}</div>}

      {error && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3">
          <p className="text-sm text-red-700">{error}</p>
          <button onClick={() => void load(false)} className="min-h-11 rounded-lg bg-red-600 px-4 text-sm font-bold text-white">Retry</button>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-6">
        <div className="col-span-2 rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 lg:col-span-1"><p className="text-[11px] font-medium text-slate-500 whitespace-nowrap">Total Orders</p><p className="mt-0.5 text-base sm:text-lg font-semibold text-slate-900 tracking-tight">{orders.length}</p></div>
        <div className="rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5"><p className="text-[11px] font-medium text-slate-500 whitespace-nowrap">Paid Orders</p><p className="mt-0.5 text-base sm:text-lg font-semibold text-slate-900 tracking-tight">{paidOrders.length}</p></div>
        <div className="rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5"><p className="text-[11px] font-medium text-slate-500 whitespace-nowrap">Pending</p><p className="mt-0.5 text-base sm:text-lg font-semibold text-slate-900 tracking-tight">{pendingCount}</p></div>
        <div className="rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5"><p className="text-[11px] font-medium text-slate-500 whitespace-nowrap">In Delivery</p><p className="mt-0.5 text-base sm:text-lg font-semibold text-slate-900 tracking-tight">{inDelivery}</p></div>
        <div className="rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5"><p className="text-[11px] font-medium text-slate-500 whitespace-nowrap">Delivered</p><p className="mt-0.5 text-base sm:text-lg font-semibold text-slate-900 tracking-tight">{delivered}</p></div>
        <div className="col-span-2 rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 lg:col-span-1"><p className="text-[11px] font-medium text-slate-500 whitespace-nowrap">Total Revenue</p><p className="mt-0.5 text-base sm:text-lg font-semibold text-slate-900 tracking-tight">{naira(revenue)}</p></div>
      </div>

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by Order ID…" className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 text-sm min-h-11" />
        </div>
        <div className="flex gap-2 overflow-x-auto pb-1 lg:overflow-visible">
          {STATUS_FILTERS.map((s) => (
            <button key={s} onClick={() => setStatusFilter(s)} className={`min-h-11 shrink-0 px-4 rounded-full text-xs font-bold ${statusFilter === s ? 'bg-[#0b1320] text-white' : 'bg-slate-100 text-slate-600'}`}>{label(s)}</button>
          ))}
        </div>
        <button onClick={() => void load(true)} disabled={refreshing} className="inline-flex min-h-11 items-center gap-2 px-4 rounded-xl border border-slate-200 text-sm font-bold shrink-0">
          <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} /> Refresh
        </button>
      </div>

      {error && orders.length > 0 && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3">
          <p className="text-sm text-amber-800">Showing cached orders — background refresh failed.</p>
          <button onClick={() => void load(true)} className="min-h-11 rounded-lg bg-amber-600 px-4 text-sm font-bold text-white">Retry</button>
        </div>
      )}

      {/* Desktop table */}
      <div className="hidden overflow-x-auto rounded-2xl border border-slate-200 bg-white md:block">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50">
            <tr>
              <th className="p-3">Order</th>
              <th className="p-3">Date</th>
              <th className="p-3">Customer</th>
              <th className="p-3">Total</th>
              <th className="p-3">Status</th>
              <th className="p-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((order) => (
              <tr key={order.id} className="border-t hover:bg-slate-50">
                <td className="p-3 font-mono text-xs">
                  <span className="inline-flex items-center gap-1">
                    {order.id.slice(0, 8)}
                    <button onClick={() => copyId(order.id)} className="text-slate-400 hover:text-[#0b1320]" aria-label="Copy ID">
                      {copied === order.id ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                    </button>
                  </span>
                </td>
                <td className="p-3 text-xs text-slate-600">{fmtDate(order.createdAt)}</td>
                <td className="p-3 text-sm">{customerOf(order.userId)?.name ?? order.userId.slice(0, 8)}</td>
                <td className="p-3">{naira(order.totalKobo)}</td>
                <div className="flex items-center gap-2">
                  <span className={`h-2 w-2 shrink-0 rounded-full ${dotClass(order.status)}`} />
                  <select
                    value={order.status}
                    onChange={(e) => setPending({ id: order.id, status: e.target.value })}
                    className="min-h-11 rounded-full border border-slate-200 bg-white px-3 text-xs font-bold text-slate-700"
                  >
                    {ALL_STATUSES.map((s) => <option key={s} value={s}>{label(s)}</option>)}
                  </select>
                </div>
                <td className="p-3">
                  <button onClick={() => void openDetail(order.id)} className="min-h-11 rounded-lg border border-slate-200 px-3 text-xs font-bold text-slate-700 hover:bg-slate-50">View Details</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile cards */}
      <div className="space-y-3 md:hidden">
        {filtered.map((order) => (
          <div key={order.id} className="rounded-2xl border border-slate-200 bg-white p-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="font-mono text-xs text-slate-500">#{order.id.slice(0, 8)}</p>
                <p className="mt-1 text-sm font-bold text-slate-900">{customerOf(order.userId)?.name ?? order.userId.slice(0, 8)}</p>
                <p className="text-xs text-slate-500">{fmtDate(order.createdAt)}</p>
              </div>
            </div>
            <div className="mt-3 flex items-center justify-between gap-3">
              <p className="text-sm font-bold text-slate-900">{naira(order.totalKobo)}</p>
              <button onClick={() => void openDetail(order.id)} className="min-h-11 rounded-lg border border-slate-200 px-3 text-xs font-bold text-slate-700">View Details</button>
            </div>
            <div className="mt-3 flex items-center gap-2">
              <span className={`h-2 w-2 shrink-0 rounded-full ${dotClass(order.status)}`} />
              <select
                value={order.status}
                onChange={(e) => setPending({ id: order.id, status: e.target.value })}
                className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs font-bold text-slate-700"
              >
                {ALL_STATUSES.map((s) => <option key={s} value={s}>{label(s)}</option>)}
              </select>
            </div>
          </div>
        ))}
      </div>

      {detail && (
        <div className="fixed inset-0 z-50 flex">
          <div className="flex-1 bg-black/40" onClick={() => setDetail(null)} />
          <div className="w-full max-w-md bg-white h-full overflow-y-auto p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-black">Order Details</h2>
              <button onClick={() => setDetail(null)}><X className="h-5 w-5" /></button>
            </div>
            <p className="font-mono text-xs text-slate-500 mb-4">{detail.order.id}</p>
            <div className="space-y-3">
              <div>
                <p className="text-xs font-bold text-slate-500">Customer</p>
                {detail.customer ? (
                  <a href="/admin/members" className="text-sm font-bold text-[#b47d11] hover:underline">{detail.customer.name} ({detail.customer.email})</a>
                ) : (
                  <p className="text-sm">{detail.order.userId}</p>
                )}
              </div>
              <div>
                <p className="text-xs font-bold text-slate-500">Total</p>
                <p className="text-sm font-bold">{naira(detail.order.totalKobo)}</p>
              </div>
              <div>
                <p className="text-xs font-bold text-slate-500 mb-2">Items</p>
                <div className="space-y-2">
                  {detail.items.map((it) => {
                    const product = it.productId ? products.find((p) => p.id === it.productId) : null;
                    const available = !!product && product.isActive !== false;
                    const image = it.media?.images?.[0] ?? PLACEHOLDER;
                    const content = (
                      <>
                        <div className="relative w-10 h-10 shrink-0">
                          <img src={image} alt="" className="w-10 h-10 rounded-lg object-cover bg-slate-100" onError={(e) => { (e.target as HTMLImageElement).src = PLACEHOLDER; }} />
                          {!it.media?.images?.[0] && <span className="absolute -bottom-1 -right-1 bg-white rounded-full p-0.5 border border-slate-200"><AlertTriangle className="h-3 w-3 text-slate-400" /></span>}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-bold truncate">{it.title}</p>
                          <p className="text-xs text-slate-500">Qty {it.quantity} · {naira(it.unitPriceKobo)}</p>
                          {available ? null : <p className="text-[10px] font-bold text-rose-600">Product no longer available</p>}
                        </div>
                      </>
                    );
                    return available && product ? (
                      <a key={it.id} href={`/products/${product.slug}`} className="flex items-center gap-3 rounded-xl border border-slate-200 p-2 hover:border-[#e5b93b]">{content}</a>
                    ) : (
                      <div key={it.id} className="flex items-center gap-3 rounded-xl border border-slate-200 p-2">{content}</div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {pending && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
            <h3 className="text-lg font-black">Update order status</h3>
            <p className="mt-1 text-sm text-slate-600">
              Order #{pending.id.slice(0, 8)} → <span className="font-bold">{label(pending.status)}</span>
            </p>
            {(pending.status === 'paid') && orders.find((o) => o.id === pending.id)?.status !== 'paid' && (
              <div className="mt-3">
                <label className="text-xs font-bold text-slate-600">Admin reason</label>
                <textarea
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Reason for manual status change"
                  rows={2}
                  className="mt-1 w-full resize-none rounded-xl border border-slate-200 p-2 text-sm"
                />
              </div>
            )}
            {confirmError && <p className="mt-2 text-xs text-red-600">{confirmError}</p>}
            <div className="mt-4 flex gap-2">
              <button onClick={() => { setPending(null); setReason(''); setConfirmError(null); }} className="min-h-11 flex-1 rounded-xl border border-slate-200 text-sm font-bold">Cancel</button>
              <button onClick={() => void applyStatus()} className="min-h-11 flex-1 rounded-xl bg-[#0b1320] text-sm font-bold text-white">Confirm</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}