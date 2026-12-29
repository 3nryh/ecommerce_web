import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useParams } from '@tanstack/react-router';
import { ShieldCheck, Truck } from 'lucide-react';
import { useState, useEffect } from 'react';
import { Spinner } from '../../components/ui/Spinner';
import { api } from '../../lib/api';
import { formatPrice } from '../../lib/format';
import { useCheckout } from '../../hooks/useOrders';

const PLACEHOLDER =
  'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="80" height="80" viewBox="0 0 80 80"%3E%3Crect fill="%23e2e8f0" width="80" height="80"/%3E%3Ctext x="50%" y="50%" font-family="sans-serif" font-size="10" fill="%2394a3b8" dominant-baseline="middle" text-anchor="middle"%3EN/A%3C/text%3E%3C/svg%3E';

type OrderItem = {
  id: string;
  orderId: string;
  productId: string;
  title: string;
  unitPriceKobo: number;
  quantity: number;
  media?: { images?: string[]; videos?: string[] } | null;
  brand?: string | null;
};

type Order = {
  id: string;
  status: string;
  totalKobo: number;
  createdAt: string;
  shipping?: { fullName: string; phone: string; line: string; city: string; state: string } | null;
  note?: string | null;
  items?: OrderItem[];
};

function statusColor(s: string) {
  if (s === 'delivered') return 'bg-emerald-50 text-emerald-700 border border-emerald-200';
  if (s === 'paid') return 'bg-indigo-50 text-indigo-700 border border-indigo-200';
  if (s === 'pending') return 'bg-amber-50 text-amber-700 border border-amber-200';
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

function CountDown({ createdAt }: { createdAt: string }) {
  const deadline = new Date(new Date(createdAt).getTime() + 48 * 60 * 60 * 1000);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  const diff = deadline.getTime() - now;
  if (diff <= 0) return <span className="text-xs font-bold text-red-600">Expired</span>;
  const h = Math.floor(diff / 3600000);
  const m = Math.floor((diff % 3600000) / 60000);
  return <span className="text-xs font-bold text-amber-600 tabular-nums">{h}h {m}m left</span>;
}

export function OrderDetail() {
  const { id } = useParams({ strict: false });
  const navigate = useNavigate();
  const checkout = useCheckout();
  const queryClient = useQueryClient();
  const [paying, setPaying] = useState(false);
  const [delivering, setDelivering] = useState(false);

  const markDelivered = async () => {
    if (delivering) return;
    setDelivering(true);
    try {
      const res = await api.orders[':id'].deliver.$patch({ param: { id: id! } });
      if (!res.ok) throw new Error('Failed to mark delivered');
      await queryClient.invalidateQueries({ queryKey: ['order', id] });
      await queryClient.invalidateQueries({ queryKey: ['orders'] });
    } catch { /* ignored; UI reflects server state on refetch */ }
    finally { setDelivering(false); }
  };

  const { data, error } = useQuery({
    queryKey: ['order', id],
    queryFn: async () => {
      const res = await api.orders[':id'].$get({ param: { id: id! } });
      if (!res.ok) throw new Error('Order not found');
      return (await res.json()) as { order: Order; items: OrderItem[] };
    },
  });

  if (error) return <p className="text-center py-16 text-red-600">{error.message}</p>;
  if (!data) return <div className="flex min-h-[400px] items-center justify-center"><Spinner /></div>;

  const order = data.order;
  const items = data.items ?? [];
  const subtotal = items.reduce((sum, i) => sum + i.unitPriceKobo * i.quantity, 0);
  const deliveryFee = Math.max(0, order.totalKobo - subtotal);

  const handlePay = () => {
    setPaying(true);
    checkout.mutate({ orderId: order.id });
  };

  const isExpired = order.status === 'pending' && Date.now() - new Date(order.createdAt).getTime() >= 48 * 60 * 60 * 1000;
  const isPending = order.status === 'pending' && !isExpired;
  const isPaid = order.status === 'paid';
  const isInDelivery = order.status === 'shipped';
  const isDelivered = order.status === 'delivered';
  const isFailed = order.status === 'cancelled' || order.status === 'refunded' || order.status === 'failed' || isExpired;

  return (
    <div className="min-h-screen bg-slate-50">
      <section className="bg-[#0b1320] py-10 w-full">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <button
            onClick={() => navigate({ to: '/account/orders' })}
            className="inline-flex items-center gap-1 text-sm font-semibold text-[#e5b93b] hover:text-[#d4a72c] transition-colors"
          >
            ← Back to My Orders
          </button>
          <div className="mt-4 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-[#b4860b]">ORDER RECEIPT</p>
              <h1 className="mt-1 text-3xl font-black text-white">Order #{order.id.slice(0, 8)}</h1>
              <p className="text-sm text-slate-300 mt-1">{new Date(order.createdAt).toLocaleString()}</p>
            </div>
            <span className={`inline-flex items-center rounded-full px-3 py-1 text-sm font-bold ${statusColor(order.status)}`}>
              {statusLabel(order.status)}
            </span>
          </div>
        </div>
      </section>

      <div className="max-w-5xl mx-auto py-8 px-4 grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 space-y-6">
          {/* Progress tracker */}
          {isPending ? (
            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-bold text-amber-900">Payment Pending</p>
                  <p className="text-sm text-amber-700 mt-1">Complete your payment before the timer expires.</p>
                </div>
                <CountDown createdAt={order.createdAt} />
              </div>
            </div>
          ) : isFailed ? (
            <div className="rounded-2xl border border-red-200 bg-red-50 p-5 shadow-sm">
              <p className="font-bold text-red-900">Payment Failed</p>
              <p className="text-sm text-red-700 mt-1">Your payment did not go through. You can retry from the orders list.</p>
            </div>
          ) : isPaid ? (
            <div className="rounded-2xl border border-indigo-200 bg-indigo-50 p-5 shadow-sm">
              <p className="font-bold text-indigo-900">Paid</p>
              <p className="text-sm text-indigo-700 mt-1">Payment confirmed — we are packing your order</p>
            </div>
          ) : (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="relative overflow-hidden">
                {['Order Placed', 'In Delivery', 'Delivered'].map((step, i) => {
                  const active = (isInDelivery && i >= 1) || isDelivered ? i <= (isDelivered ? 2 : 1) : i === 0;
                  return (
                    <div key={step} className="relative flex-1 flex flex-col items-center">
                      <div className={`relative z-10 w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold ${active ? 'bg-[#e5b93b] text-[#0b1320]' : 'bg-slate-200 text-slate-500'}`}>
                        {i + 1}
                      </div>
                      <p className={`mt-2 text-xs font-semibold ${active ? 'text-[#0b1320]' : 'text-slate-400'}`}>{step}</p>
                      {i < 2 && <div className={`hidden sm:block absolute top-1/2 -translate-y-1/2 z-0 left-0 right-0 h-0.5 ${active ? 'bg-[#e5b93b]' : 'bg-slate-200'}`} />}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Itemized products card */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-lg font-bold text-[#0b1320] mb-4">Items Ordered</h2>
            <div className="space-y-4">
              {items.map((it) => (
                <div key={it.id} className="flex items-center gap-4">
                  <img
                    src={it.media?.images?.[0] ?? PLACEHOLDER}
                    alt={it.title}
                    className="w-16 h-16 rounded-xl object-cover border border-slate-200 shrink-0"
                    onError={(e) => { (e.target as HTMLImageElement).src = PLACEHOLDER; }}
                  />
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-[#0b1320] text-sm truncate">{it.title}</p>
                    {it.brand && <p className="text-xs text-slate-500">{it.brand}</p>}
                    <p className="text-xs text-slate-500 mt-0.5">Qty: {it.quantity}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-xs text-slate-500">{formatPrice(it.unitPriceKobo)} each</p>
                    <p className="font-bold text-[#0b1320] text-sm">{formatPrice(it.unitPriceKobo * it.quantity)}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="lg:col-span-4 space-y-6">
          {/* Delivery address + payment summary card */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-lg font-bold text-[#0b1320] mb-4">Delivery Address</h2>
            {order.shipping ? (
              <div className="space-y-1 text-sm text-slate-600">
                <p className="font-semibold text-[#0b1320]">{order.shipping.fullName}</p>
                <p>{order.shipping.phone}</p>
                <p>{order.shipping.line}</p>
                <p>{order.shipping.city}, {order.shipping.state}</p>
              </div>
            ) : (
              <p className="text-sm text-slate-500">No shipping address recorded.</p>
            )}

            <div className="mt-6 pt-4 border-t border-slate-200">
              <h3 className="text-sm font-bold text-[#0b1320] mb-3">Payment Summary</h3>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between text-slate-600">
                  <span>Subtotal</span>
                  <span>{formatPrice(subtotal)}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Delivery Fee</span>
                  <span>{formatPrice(deliveryFee)}</span>
                </div>
                <div className="flex justify-between font-extrabold text-[#0b1320] pt-2 border-t border-slate-100">
                  <span>Total</span>
                  <span>{formatPrice(order.totalKobo)}</span>
                </div>
              </div>
            </div>

            <div className="mt-6">
              {isPending && (
                <button
                  onClick={handlePay}
                  disabled={paying || checkout.isPending}
                  className="w-full rounded-xl bg-[#e5b93b] px-4 py-3 font-bold text-[#0b1320] hover:bg-[#d4a72c] min-h-[44px] transition-colors disabled:opacity-50"
                >
                  {paying || checkout.isPending ? 'Processing…' : 'Complete Payment'}
                </button>
              )}
              {isInDelivery && (
                <button
                  onClick={markDelivered}
                  disabled={delivering}
                  className="w-full rounded-xl bg-emerald-600 text-white px-4 py-3 font-bold hover:bg-emerald-700 min-h-[44px] transition-colors disabled:opacity-50"
                >
                  {delivering ? 'Marking…' : 'Mark as Delivered'}
                </button>
              )}
              {isDelivered && (
                <button
                  onClick={() => navigate({ to: '/products' })}
                  className="w-full rounded-xl bg-[#0b1320] text-white px-4 py-3 font-bold hover:bg-slate-800 min-h-[44px] transition-colors"
                >
                  Reorder Items
                </button>
              )}
              {isFailed && (
                <button
                  onClick={() => navigate({ to: '/products' })}
                  className="w-full rounded-xl border border-red-200 text-red-600 px-4 py-3 font-bold hover:bg-red-50 min-h-[44px] transition-colors"
                >
                  Reorder Items
                </button>
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-2 text-sm text-slate-600">
              <ShieldCheck className="h-4 w-4 text-[#e5b93b]" />
              100% Authenticated
            </div>
            <div className="flex items-center gap-2 text-sm text-slate-600 mt-2">
              <Truck className="h-4 w-4 text-[#e5b93b]" />
              Nationwide Delivery
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}