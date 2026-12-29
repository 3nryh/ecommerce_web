import { useEffect, useState } from 'react';
import { api } from '../../lib/api';
import { Spinner } from '../../components/ui/Spinner';
import { Search, RefreshCw, Copy, Check, X } from 'lucide-react';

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
  items: { id: string; productId: string | null; title: string; unitPriceKobo: number; quantity: number; media: unknown }[];
  customer: { id: string; name: string; email: string } | null;
};

const STATUSES = ['all', 'pending', 'paid', 'shipped', 'delivered', 'failed'];

const dotClass = (s: string) => {
  switch (s) {
    case 'pending': return 'bg-amber-500';
    case 'paid': return 'bg-emerald-500';
    case 'shipped': return 'bg-blue-500';
    case 'delivered': return 'bg-green-500';
    case 'failed': return 'bg-rose-500';
    case 'cancelled': return 'bg-rose-500';
    default: return 'bg-slate-400';
  }
};

const label = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

const naira = (kobo: number) => `₦${(kobo / 100).toLocaleString()}`;

export function AdminOrders() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [toast, setToast] = useState<string | null>(null);
  const [detail, setDetail] = useState<OrderDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);

  async function load(isRefresh = false) {
    if (isRefresh) setRefreshing(true); else setLoading(true);
    setError(null);
    try {
      const response = await api.admin.orders.$get();
      if (!response.ok) throw new Error('Unable to load orders');
      setOrders(await response.json());
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to load orders');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

useEffect(() => { void load(); const iv = setInterval(() => void load(true), 15000); return () => clearInterval(iv); }, []);

  async function update(id: string, status: string) {
    const response = await api.admin.orders[':id'].status.$patch({ param: { id }, json: { status: status as 'pending' | 'paid' | 'shipped' | 'delivered' } });
    if (!response.ok) { setError('Failed to update status'); return; }
    setOrders((cur) => cur.map((o) => (o.id === id ? { ...o, status } : o)));
    setToast(`Order #${id.slice(0, 8)} updated to ${status}`);
    setTimeout(() => setToast(null), 3000);
  }

  async function openDetail(id: string) {
    setDetailLoading(true);
    try {
      const res = await api.admin.orders[':id'].$get({ param: { id } });
      if (res.ok) setDetail(await res.json());
    } finally {
      setDetailLoading(false);
    }
  }

  function copyId(id: string) {
    navigator.clipboard?.writeText(id);
    setCopied(id);
    setTimeout(() => setCopied(null), 1500);
  }

  const filtered = orders.filter((o) => {
    if (statusFilter !== 'all' && o.status !== statusFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      if (!o.id.toLowerCase().includes(q)) return false;
    }
    return true;
  });

  const total = orders.length;
  const pending = orders.filter((o) => o.status === 'pending').length;
  const revenue = orders.filter((o) => o.status === 'paid' || o.status === 'delivered').reduce((s, o) => s + o.totalKobo, 0);
  const cancelled = orders.filter((o) => o.status === 'cancelled' || o.status === 'failed').length;

  if (loading) return <Spinner />;
  if (error) return <p className="text-red-600">{error}</p>;

  return (
    <div className="space-y-6 p-4 sm:p-6 lg:p-8">
      {toast && <div className="fixed top-4 right-4 z-50 rounded-xl bg-[#0b1320] text-white px-4 py-2 text-sm shadow-lg">{toast}</div>}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4"><p className="text-xs text-slate-500">Total Orders</p><p className="text-2xl font-black text-slate-900">{total}</p></div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4"><p className="text-xs text-slate-500">Pending</p><p className="text-2xl font-black text-slate-900">{pending}</p></div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4"><p className="text-xs text-slate-500">Paid Revenue</p><p className="text-2xl font-black text-slate-900">{naira(revenue)}</p></div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4"><p className="text-xs text-slate-500">Cancelled/Failed</p><p className="text-2xl font-black text-slate-900">{cancelled}</p></div>
      </div>

      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by Order ID or customer…" className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-sm" />
        </div>
        <div className="flex gap-2 flex-wrap">
          {STATUSES.map((s) => (
            <button key={s} onClick={() => setStatusFilter(s)} className={`px-3 py-1.5 rounded-full text-xs font-bold ${statusFilter === s ? 'bg-[#0b1320] text-white' : 'bg-slate-100 text-slate-600'}`}>{s}</button>
          ))}
        </div>
        <button onClick={() => void load(true)} disabled={refreshing} className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-200 text-sm font-bold">
          <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} /> Refresh
        </button>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50">
            <tr>
              <th className="p-3">Order</th>
              <th className="p-3">Total</th>
              <th className="p-3">Status</th>
              <th className="p-3">Details</th>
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
                <td className="p-3">{naira(order.totalKobo)}</td>
                <td className="p-3">
                  <select value={order.status} onChange={(e) => void update(order.id, e.target.value)} className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700">
                    {['pending','paid','shipped','delivered','failed'].map((s) => <option key={s} value={s}>{label(s)}</option>)}
                  </select>
                </td>
                <td className="p-3">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2 py-1 text-xs font-bold text-slate-700">
                    <span className={`h-1.5 w-1.5 rounded-full ${dotClass(order.status)}`} />
                    {label(order.status)}
                  </span>
                </td>
                <td className="p-3">
                  <button onClick={() => void openDetail(order.id)} className="text-xs font-bold text-slate-600 hover:text-[#0b1320] hover:underline">View Details</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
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
                <p className="text-xs font-bold text-slate-500">Status</p>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2 py-1 text-xs font-bold text-slate-700">
                  <span className={`h-1.5 w-1.5 rounded-full ${dotClass(detail.order.status)}`} />
                  {label(detail.order.status)}
                </span>
              </div>
              <div>
                <p className="text-xs font-bold text-slate-500">Total</p>
                <p className="text-sm font-bold">{naira(detail.order.totalKobo)}</p>
              </div>
              <div>
                <p className="text-xs font-bold text-slate-500 mb-2">Items</p>
                <div className="space-y-2">
                  {detail.items.map((it) => (
                    <a key={it.id} href="/admin/products" className="flex items-center gap-3 rounded-xl border border-slate-200 p-2 hover:border-[#e5b93b]">
                      <div className="w-10 h-10 rounded-lg bg-slate-100 shrink-0" />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-bold truncate">{it.title}</p>
                        <p className="text-xs text-slate-500">Qty {it.quantity} · {naira(it.unitPriceKobo)}</p>
                      </div>
                    </a>
                  ))}
                </div>
              </div>
<div className="flex gap-2 mt-4">
              {detail.order.status === 'paid' && (
                <button onClick={() => void update(detail.order.id, 'shipped').then(() => setDetail((d) => d ? { ...d, order: { ...d.order, status: 'shipped' } } : d))} className="flex-1 rounded-xl bg-blue-600 px-4 py-2 text-sm font-bold text-white">Mark Shipped</button>
              )}
              {detail.order.status === 'shipped' && (
                <button onClick={() => void update(detail.order.id, 'delivered').then(() => setDetail((d) => d ? { ...d, order: { ...d.order, status: 'delivered' } } : d))} className="flex-1 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-bold text-white">Mark Delivered</button>
              )}
              <button onClick={() => { window.location.href = '/admin/messages'; }} className="flex-1 rounded-xl bg-[#e5b93b] px-4 py-2 text-sm font-bold text-[#0b1320]">Message Customer</button>
            </div>
            </div>
          </div>
        </div>
      )}
      {detailLoading && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/20"><Spinner /></div>}
    </div>
  );
}
