import { useEffect, useRef, useState } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { api } from '../../lib/api';
import { formatPrice } from '../../lib/format';
import { Spinner } from '../../components/ui/Spinner';
import { RotateCcw } from 'lucide-react';
import { useCheckout } from '../../hooks/useOrders';
import { useMe } from '../../hooks/useMe';

type OrderItem = {
  id: string;
  orderId: string;
  productId: string;
  title: string;
  unitPriceKobo: number;
  quantity: number;
  media?: { images?: string[]; videos?: string[] } | null;
};

type Order = {
  id: string;
  status: string;
  totalKobo: number;
  createdAt: string;
  shipping?: { fullName: string; phone: string; line: string; city: string; state: string } | null;
  items?: OrderItem[];
};

const TABS = ['All', 'Pending', 'Paid', 'In Delivery', 'Delivered', 'Failed'] as const;

const PLACEHOLDER =
  'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="80" height="80" viewBox="0 0 80 80"%3E%3Crect fill="%23e2e8f0" width="80" height="80"/%3E%3Ctext x="50%" y="50%" font-family="sans-serif" font-size="10" fill="%2394a3b8" dominant-baseline="middle" text-anchor="middle"%3EN/A%3C/text%3E%3C/svg%3E';

function statusColor(s: string) {
  if (s === 'delivered') return 'bg-emerald-50 text-emerald-700 border border-emerald-200';
  if (s === 'pending') return 'bg-amber-50 text-amber-700 border border-amber-200';
  if (s === 'paid') return 'bg-indigo-50 text-indigo-700 border border-indigo-200';
  if (s === 'shipped') return 'bg-blue-50 text-blue-700 border border-blue-200';
  if (s === 'cancelled' || s === 'refunded' || s === 'failed') return 'bg-red-50 text-red-600 border border-red-200';
  return 'bg-slate-50 text-slate-600 border border-slate-200';
}

function statusLabel(s: string) {
  if (s === 'pending') return 'Pending';
  if (s === 'paid') return 'Paid';
  if (s === 'shipped') return 'In Delivery';
  if (s === 'delivered') return 'Delivered';
  if (s === 'cancelled') return 'Cancelled';
  if (s === 'refunded') return 'Refunded';
  return 'Failed';
}

function matchTab(o: Order, t: (typeof TABS)[number]) {
  if (t === 'All') return true;
  if (t === 'Pending') return o.status === 'pending';
  if (t === 'Paid') return o.status === 'paid';
  if (t === 'In Delivery') return o.status === 'shipped';
  if (t === 'Delivered') return o.status === 'delivered';
  return o.status === 'cancelled' || o.status === 'refunded' || o.status === 'failed';
}

export function Orders() {
  const navigate = useNavigate();
  const checkout = useCheckout();
  const { data: me, isLoading: authLoading } = useMe();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<(typeof TABS)[number]>('All');
  const [payingId, setPayingId] = useState<string | null>(null);
  const [deliveringId, setDeliveringId] = useState<string | null>(null);
  const pollingInterval = useRef<number | null>(null);

  const fetchOrders = async () => {
    const res = await api.orders.$get();
    if (res.ok) setOrders((await res.json()) as Order[]);
  };

  useEffect(() => {
    if (authLoading || !me) return;
    let cancelled = false;
    (async () => {
      try {
        await fetchOrders();
      } finally { if (!cancelled) setLoading(false); }
    })();
    return () => { cancelled = true; };
  }, [authLoading, me]);

  useEffect(() => {
    if (authLoading || !me) return;
    const start = () => {
      if (pollingInterval.current !== null) return;
      pollingInterval.current = window.setInterval(() => {
        if (document.visibilityState === 'visible') {
          void fetchOrders();
        }
      }, 15000);
    };
    const stop = () => {
      if (pollingInterval.current !== null) {
        window.clearInterval(pollingInterval.current);
        pollingInterval.current = null;
      }
    };
    const onFocus = () => { void fetchOrders(); };
    const onVisibility = () => {
      if (document.visibilityState === 'visible') start();
      else stop();
    };
    onVisibility();
    window.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('focus', onFocus);
    return () => {
      window.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('focus', onFocus);
      stop();
    };
  }, [authLoading, me]);

  const counts = TABS.reduce<Record<(typeof TABS)[number], number>>(
    (acc, t) => ({ ...acc, [t]: orders.filter((o) => matchTab(o, t)).length }),
    { All: orders.length, Pending: 0, Paid: 0, 'In Delivery': 0, Delivered: 0, Failed: 0 },
  );

  const filtered = orders.filter((o) => matchTab(o, tab));

  const pay = (id: string) => {
    setPayingId(id);
    checkout.mutate({ orderId: id });
  };

  const markDelivered = async (id: string) => {
    if (deliveringId === id) return;
    setDeliveringId(id);
    try {
      const res = await api.orders[':id'].deliver.$patch({ param: { id } });
      if (!res.ok) throw new Error('Failed to mark delivered');
      await fetchOrders();
    } catch { /* ignored; UI reflects server state on refetch */ }
    finally { setDeliveringId(null); }
  };

  const isExpired = (o: Order) => {
    if (o.status !== 'pending') return false;
    return Date.now() - new Date(o.createdAt).getTime() >= 48 * 60 * 60 * 1000;
  };

  if (authLoading || loading) return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center">
      <Spinner />
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50">
      <section className="bg-[#0b1320] py-6 sm:py-10 w-full">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-bold uppercase tracking-widest text-[#b4860b]">MY ACCOUNT</p>
          <h1 className="mt-1 text-3xl font-black text-white">My Orders</h1>
        </div>
      </section>
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex gap-2 overflow-x-auto no-scrollbar mb-6 whitespace-nowrap pr-4">
          {TABS.map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-3 py-1.5 rounded-full text-xs font-bold shrink-0 whitespace-nowrap transition-colors ${tab === t ? 'bg-[#e5b93b] text-[#0b1320]' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
            >
              {t} ({counts[t]})
            </button>
          ))}
        </div>
        {!loading && filtered.length === 0 && <p className="py-16 text-center text-gray-500">No orders in this category.</p>}
        <div className="space-y-4">
          {filtered.map((o) => {
            const expired = isExpired(o);
            const status = expired ? 'failed' : o.status;
            const items = (o.items ?? []).slice(0, 2);
            const extra = (o.items?.length ?? 0) - 2;
            return (
              <div key={o.id} className="rounded-2xl border border-slate-200 shadow-sm p-3.5 sm:p-5 bg-white">
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div className="flex flex-col gap-1">
                    <p className="font-bold text-[#0b1320] text-sm sm:text-base">Order #{o.id.slice(0, 8)}</p>
                    <span className="text-[11px] text-slate-400">{new Date(o.createdAt).toLocaleString()}</span>
                  </div>
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${statusColor(status)}`}>{statusLabel(status)}</span>
                </div>

                <div className="flex items-center justify-between gap-2 my-3">
                  <div className="flex items-center gap-1.5">
                    {items.map((it) => (
                      <img
                        key={it.id}
                        src={it.media?.images?.[0] ?? PLACEHOLDER}
                        alt={it.title}
                        className="w-10 h-10 rounded-lg object-cover shrink-0"
                        onError={(e) => { (e.target as HTMLImageElement).src = PLACEHOLDER; }}
                      />
                    ))}
                    {extra > 0 && (
                      <span className="w-8 h-8 rounded-lg bg-slate-100 text-slate-600 text-[11px] font-bold flex items-center justify-center shrink-0">+{extra}</span>
                    )}
                  </div>
                  <p className="text-sm sm:text-base font-extrabold text-[#0b1320] whitespace-nowrap ml-auto">{formatPrice(o.totalKobo)}</p>
                </div>

                <div className="grid grid-cols-2 gap-2.5 w-full">
                  {o.status === 'paid' && (
                    <p className="col-span-2 text-xs font-semibold text-indigo-700">Payment confirmed — we are packing your order</p>
                  )}
                  <button
                    onClick={() => navigate({ to: '/account/orders/$id', params: { id: o.id } })}
                    className="!text-[11px] sm:!text-xs px-2 h-9 rounded-xl font-bold whitespace-nowrap flex items-center justify-center border border-slate-300 text-[#0b1320] hover:bg-slate-50 transition-colors"
                  >
                    View Details
                  </button>
                  {!expired && o.status === 'pending' && (
                    <button
                      onClick={() => pay(o.id)}
                      disabled={payingId === o.id || checkout.isPending}
                      className="!text-[11px] sm:!text-xs px-2 h-9 rounded-xl font-bold whitespace-nowrap flex items-center justify-center bg-[#e5b93b] text-[#0b1320] hover:bg-[#d4a72c] transition-colors disabled:opacity-50"
                    >
                      {payingId === o.id ? 'Processing…' : <><span className="sm:hidden">Pay Now</span><span className="hidden sm:inline">Complete Payment</span></>}
                    </button>
                  )}
                  {o.status === 'shipped' && (
                    <button
                      onClick={() => markDelivered(o.id)}
                      className="h-9 px-2 text-[11px] sm:text-xs font-bold rounded-xl whitespace-nowrap flex items-center justify-center bg-emerald-600 text-white hover:bg-emerald-700 transition-colors"
                    >
                      Mark as Delivered
                    </button>
                  )}
                  {(expired || o.status === 'cancelled' || o.status === 'refunded' || o.status === 'failed') && (
                    <button
                      onClick={() => navigate({ to: '/products' })}
                      className="h-9 px-2 text-[11px] sm:text-xs font-bold rounded-xl whitespace-nowrap flex items-center justify-center border border-red-200 text-red-600 hover:bg-red-50 transition-colors"
                    >
                      <RotateCcw className="h-3.5 w-3.5 mr-1.5" /> Reorder Items
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}