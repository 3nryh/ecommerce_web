import { useEffect, useState } from 'react';
import { api } from '../../lib/api';
import { formatPrice } from '../../lib/format';
import { Spinner } from '../../components/ui/Spinner';

type Order = { id: string; status: string; totalKobo: number; createdAt: string };

const TABS = ['All', 'Pending', 'In Delivery', 'Delivered', 'Failed'] as const;

function statusColor(s: string) {
  if (s === 'delivered') return 'bg-emerald-50 text-emerald-700 border border-emerald-200';
  if (s === 'pending') return 'bg-amber-50 text-amber-700 border border-amber-200';
  if (s === 'shipped') return 'bg-blue-50 text-blue-700 border border-blue-200';
  if (s === 'cancelled' || s === 'refunded') return 'bg-red-50 text-red-600 border border-red-200';
  return 'bg-slate-50 text-slate-600 border border-slate-200';
}

export function Orders() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<(typeof TABS)[number]>('All');

  useEffect(() => {
    (async () => {
      try {
        const res = await api.orders.$get();
        if (res.ok) setOrders(await res.json());
      } finally { setLoading(false); }
    })();
  }, []);

  const filtered = orders.filter((o) => {
    if (tab === 'All') return true;
    if (tab === 'Pending') return o.status === 'pending';
    if (tab === 'In Delivery') return o.status === 'shipped';
    if (tab === 'Delivered') return o.status === 'delivered';
    if (tab === 'Failed') return o.status === 'cancelled' || o.status === 'refunded';
    return true;
  });

  return (
    <div>
      <section className="bg-[#0b1320] py-10 w-full">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-bold uppercase tracking-widest text-[#b4860b]">MY ACCOUNT</p>
          <h1 className="mt-1 text-3xl font-black text-white">My Orders</h1>
        </div>
      </section>
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex gap-2 overflow-x-auto overflow-hidden mb-6 scrollbar-hide">
          {TABS.map((t) => (
            <button key={t} onClick={() => setTab(t)} className={`px-4 py-2 rounded-full text-sm font-bold whitespace-nowrap shrink-0 ${tab === t ? 'bg-[#e5b93b] text-[#0b1320]' : 'bg-slate-100 text-slate-600'}`}>
              {t}
            </button>
          ))}
        </div>
        {loading && <Spinner />}
        {!loading && filtered.length === 0 && <p className="py-16 text-center text-gray-500">No orders in this category.</p>}
        <div className="space-y-4">
          {filtered.map((o) => (
            <div key={o.id} className="rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6 bg-white">
              <div className="flex items-center justify-between mb-2">
                <p className="font-bold text-[#0b1320]">Order #{o.id.slice(0, 8)}</p>
                <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${statusColor(o.status)}`}>{o.status}</span>
              </div>
              <p className="text-sm text-slate-600">{new Date(o.createdAt).toLocaleString()}</p>
              <p className="mt-2 font-extrabold text-[#0b1320]">{formatPrice(o.totalKobo)}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}