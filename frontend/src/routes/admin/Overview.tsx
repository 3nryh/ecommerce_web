import { useEffect, useState } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { api } from '../../lib/api';
import { formatPrice } from '../../lib/format';
import { Spinner } from '../../components/ui/Spinner';
import { ResponsiveContainer, LineChart, Line, CartesianGrid, XAxis, YAxis, Tooltip, PieChart, Pie, Cell, BarChart, Bar } from 'recharts';

type Product = { id: string; title: string; slug: string; brand: string; description: string; tags: string[]; media: { images: string[]; videos: string[] }; priceKobo: number; compareAtKobo: number | null; stockCount: number; collectionId: string | null; isActive: boolean; createdAt: string };
type Order = { id: string; userId: string; status: string; totalKobo: number; shipping: { fullName?: string } | null; note: string | null; itemCount: number; createdAt: string; updatedAt: string };

const BUILD_TIME = '2026-12-30T12:49:00Z';

export function AdminOverview() {
  const navigate = useNavigate();
  const setTab = (t: string) => navigate({ to: `/admin/${t}` });
  const [range, setRange] = useState<'7d' | '30d' | '12m' | 'all'>('30d');
  const [ov, setOv] = useState<{
    totalSalesKobo: number; paidOrderCount: number; deliveredCount: number; pendingCount: number; inDeliveryCount: number;
    lowStockCount: number; outOfStockCount: number; unreadMessages: number; memberCount: number; productCount: number;
    needsAttention: number;
    revenueOverTime: { label: string; revenue: number }[];
    statusBreakdown: { status: string; count: number }[];
    topProducts: { id: string; title: string; sold: number; revenue: number }[];
    recentOrders: Order[]; lowStockProducts: Product[];
    trackingSince: string;
    funnel: { visitors: number; addedToCartOrWishlist: number; paidOrders: number; olderPaidOrders: number; cartCount: number; wishlistCount: number; loggedInCount: number };
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.admin.overview.$get({ query: { range } });
      if (res.ok) {
        const data = await res.json();
        setOv(data as typeof ov);
      } else {
        setError('Failed to load dashboard data.');
      }
    } catch {
      setError('Failed to load dashboard data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void load(); }, [range]);

  const STATUS_COLORS: Record<string, string> = {
    pending: '#f59e0b', paid: '#6366f1', shipped: '#3b82f6', delivered: '#10b981',
    failed: '#ef4444', cancelled: '#94a3b8', refunded: '#94a3b8',
  };

  if (loading) return <Spinner />;
  if (error) return (
    <div className="py-16 text-center">
      <p className="text-red-600">{error}</p>
      <button onClick={() => void load()} className="mt-4 inline-block rounded-xl bg-[#e5b93b] px-6 py-2 font-extrabold text-[#0b1320] hover:bg-[#d4a72c]">Retry</button>
    </div>
  );
  if (!ov) return null;

  const kpis = [
    { label: 'Revenue', value: formatPrice(ov.totalSalesKobo), color: '#b47d11', sub: `${ov.paidOrderCount} paid orders`, link: 'orders' },
    { label: 'Delivered Orders', value: String(ov.deliveredCount), color: '#10b981', sub: 'completed', link: 'orders' },
    { label: 'Unread Messages', value: String(ov.unreadMessages), color: '#3b82f6', sub: 'customer inquiries', link: 'messages' },
    { label: 'Members', value: String(ov.memberCount), color: '#8b5cf6', sub: 'registered users', link: 'members' },
    { label: 'Products', value: String(ov.productCount), color: '#06b6d4', sub: 'active (excl. deleted)', link: 'products' },
    { label: 'Needs Attention', value: String(ov.needsAttention), color: '#ef4444', sub: 'pending + low stock', link: 'orders' },
  ];

  const funnelStages = [
    { label: 'Visitors', count: ov.funnel.visitors, color: '#3b82f6' },
    { label: 'Added to Cart or Wishlist', count: Math.min(ov.funnel.addedToCartOrWishlist, ov.funnel.visitors), color: '#f59e0b' },
    { label: 'Placed a Paid Order', count: Math.min(ov.funnel.paidOrders, ov.funnel.addedToCartOrWishlist), color: '#10b981' },
  ];

  const statusColor = (s: string) => {
    if (s === 'delivered') return 'bg-emerald-50 text-emerald-700 border border-emerald-200';
    if (s === 'paid') return 'bg-indigo-50 text-indigo-700 border border-indigo-200';
    if (s === 'shipped') return 'bg-blue-50 text-blue-700 border border-blue-200';
    if (s === 'pending') return 'bg-amber-50 text-amber-700 border border-amber-200';
    if (s === 'cancelled' || s === 'refunded' || s === 'failed') return 'bg-red-50 text-red-600 border border-red-200';
    return 'bg-slate-50 text-slate-600 border border-slate-200';
  };

  return (
    <div className="w-full min-w-0 max-w-full overflow-x-hidden space-y-4 px-4 sm:px-6 lg:px-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h2 className="text-xl font-black text-[#0b1320]">Overview</h2>
        <select value={range} onChange={(e) => setRange(e.target.value as typeof range)} className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-bold">
          <option value="7d">Last 7 days</option>
          <option value="30d">Last 30 days</option>
          <option value="12m">Last 12 months</option>
          <option value="all">All time</option>
        </select>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 min-w-0">
        {kpis.map((k) => (
          <button key={k.label} onClick={() => setTab(k.link)} className="min-w-0 max-w-full overflow-hidden bg-white border border-slate-200 rounded-2xl p-3 sm:p-4 shadow-sm text-left hover:border-[#e5b93b] transition-colors cursor-pointer">
            <p className="text-xs font-bold mb-1" style={{ color: k.color }}>{k.label}</p>
            <p className="text-lg sm:text-xl font-extrabold text-[#0b1320] truncate">{k.value}</p>
            <p className="mt-1 text-[10px] text-slate-500 truncate">{k.sub}</p>
          </button>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2 min-w-0">
        <div className="min-w-0 max-w-full bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 shadow-sm overflow-hidden">
          <h3 className="text-sm font-bold text-[#0b1320] mb-4">Revenue Over Time</h3>
          {ov.revenueOverTime.length === 0 ? (
            <div className="h-[240px] flex items-center justify-center text-slate-400 text-sm">No revenue data</div>
          ) : (
            <div className="h-[240px] min-w-0" style={{ touchAction: 'pan-y' }}>
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={ov.revenueOverTime}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="label" tick={{ fontSize: 10 }} />
                  <YAxis tickFormatter={(v) => formatPrice(v)} tick={{ fontSize: 10 }} width={70} />
                  <Tooltip formatter={(v) => formatPrice(Number(v))} />
                  <Line type="monotone" dataKey="revenue" stroke="#b47d11" strokeWidth={2} dot={false} isAnimationActive={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="min-w-0 max-w-full bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 shadow-sm overflow-hidden">
          <h3 className="text-sm font-bold text-[#0b1320] mb-4">Customer Funnel</h3>
          <div className="space-y-3">
            {funnelStages.map((stage, i) => {
              const pct = i === 0 ? 100 : ov.funnel.visitors > 0 ? Math.round((stage.count / ov.funnel.visitors) * 100) : 0;
              return (
                <div key={stage.label} className="flex items-center gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between text-xs mb-1">
                      <span className="font-bold text-[#0b1320] truncate">{stage.label}</span>
                      <span className="text-slate-500 shrink-0">{stage.count} ({pct}%)</span>
                    </div>
                    <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: stage.color }} />
                    </div>
                  </div>
                </div>
              );
            })}
            <p className="text-[10px] text-slate-400 mt-2">Tracking since {ov.trackingSince}</p>
            <p className="text-[10px] text-slate-400">Cart: {ov.funnel.cartCount} · Wishlist: {ov.funnel.wishlistCount} · Logged-in: {ov.funnel.loggedInCount}</p>
            {ov.funnel.olderPaidOrders > 0 && (
              <p className="text-[10px] text-slate-400">Older paid orders (before tracking): {ov.funnel.olderPaidOrders}</p>
            )}
          </div>
        </div>
      </div>

      <div className="min-w-0 max-w-full bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 shadow-sm overflow-hidden">
        <h3 className="text-sm font-bold text-[#0b1320] mb-4">Top 5 Selling Products (Paid Orders)</h3>
        {ov.topProducts.length === 0 ? (
          <div className="h-[240px] flex items-center justify-center text-slate-400 text-sm">No product data</div>
        ) : (
          <div className="min-w-0">
            <div className="hidden md:block h-[240px]" style={{ touchAction: 'pan-y' }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={ov.topProducts}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="title" tick={{ fontSize: 10 }} />
                  <YAxis tick={{ fontSize: 10 }} />
                  <Tooltip formatter={(v, n) => n === 'revenue' ? formatPrice(Number(v)) : Number(v)} />
                  <Bar dataKey="sold" fill="#b47d11" isAnimationActive={false} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <ul className="md:hidden space-y-3">
              {ov.topProducts.map((p) => {
                const max = Math.max(...ov.topProducts.map((x) => x.sold), 1);
return (
                  <li key={p.id} className="flex items-center gap-2 cursor-pointer hover:bg-slate-50 rounded px-1 py-0.5" onClick={() => navigate({ to: '/admin/products' })}>
                    <span className="font-bold text-[#0b1320] text-sm truncate max-w-[50%]">{p.title}</span>
                    <div className="flex-1 h-3 bg-slate-100 rounded-full overflow-hidden">
                      <div className="h-full bg-[#b47d11] rounded-full" style={{ width: `${(p.sold / max) * 100}%` }} />
                    </div>
                    <span className="text-xs font-bold text-slate-500 shrink-0">{p.sold}</span>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>

      <div className="grid gap-4 lg:grid-cols-2 min-w-0">
        <div className="min-w-0 max-w-full bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 shadow-sm overflow-hidden">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-[#0b1320]">Recent Orders</h3>
            <button onClick={() => setTab('orders')} className="text-xs font-bold text-[#b47d11] hover:underline cursor-pointer">View all</button>
          </div>
          {ov.recentOrders.length === 0 ? (
            <p className="text-sm text-slate-400">No recent orders</p>
          ) : (
            <ul className="space-y-1">
              {ov.recentOrders.slice(0, 5).map((o) => (
                <li key={o.id} onClick={() => navigate({ to: '/admin/orders' })} className="flex items-center justify-between gap-2 text-sm cursor-pointer hover:bg-slate-50 rounded px-1 py-1 min-w-0">
                  <span className="font-bold text-[#0b1320] truncate min-w-0">#{o.id.slice(0, 8)}</span>
                  <span className="flex items-center gap-2 shrink-0">
                    <span className="text-slate-500">{formatPrice(o.totalKobo)}</span>
                    <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${statusColor(o.status)}`}>{o.status}</span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="min-w-0 max-w-full bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 shadow-sm overflow-hidden">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-[#0b1320]">Low Stock Products</h3>
            <button onClick={() => setTab('products')} className="text-xs font-bold text-[#b47d11] hover:underline cursor-pointer">View all</button>
          </div>
          {ov.lowStockProducts.length === 0 ? (
            <p className="text-sm text-slate-400">All products stocked</p>
          ) : (
            <ul className="space-y-1">
              {ov.lowStockProducts.slice(0, 5).map((p) => (
                <li key={p.id} onClick={() => navigate({ to: '/admin/products' })} className="flex items-center justify-between gap-2 text-sm cursor-pointer hover:bg-slate-50 rounded px-1 py-1 min-w-0">
                  <span className="font-bold text-[#0b1320] truncate min-w-0">{p.title}</span>
                  <span className={`text-xs font-bold shrink-0 ${p.stockCount <= 0 ? 'text-red-600' : 'text-amber-600'}`}>{p.stockCount <= 0 ? 'Out of stock' : `Low: ${p.stockCount}`}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="min-w-0 max-w-full bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 shadow-sm overflow-hidden">
        <h3 className="text-sm font-bold text-[#0b1320] mb-4">Order Status Breakdown</h3>
        {ov.statusBreakdown.length === 0 ? (
          <div className="h-[160px] flex items-center justify-center text-slate-400 text-sm">No order data</div>
        ) : (
          <div className="flex flex-col sm:flex-row items-center gap-4 min-w-0">
            <div className="h-[160px] w-full max-w-[200px] shrink-0" style={{ touchAction: 'pan-y' }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={ov.statusBreakdown} dataKey="count" nameKey="status" cx="50%" cy="50%" innerRadius={40} outerRadius={65} paddingAngle={2} isAnimationActive={false}>
                    {ov.statusBreakdown.map((s, i) => <Cell key={i} fill={STATUS_COLORS[s.status] ?? '#cbd5e1'} />)}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="flex flex-wrap gap-2">
              {ov.statusBreakdown.map((s) => (
                <button key={s.status} onClick={() => setTab('orders')} className="flex items-center gap-1 text-xs cursor-pointer hover:underline">
                  <span className="w-3 h-3 rounded-full" style={{ backgroundColor: STATUS_COLORS[s.status] ?? '#cbd5e1' }} />
                  {s.status} ({s.count})
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      <p className="mt-4 text-center text-xs text-slate-400">Build: {BUILD_TIME}</p>
    </div>
  );
}