import { useEffect, useState } from 'react';
import { api } from '../../lib/api';
import { formatPrice } from '../../lib/format';
import { Spinner } from '../../components/ui/Spinner';

type Product = { id: string; title: string; slug: string; brand: string; description: string; tags: string[]; media: { images: string[]; videos: string[] }; priceKobo: number; compareAtKobo: number | null; stockCount: number; collectionId: string | null; isActive: boolean; createdAt: string };
type Shipping = { fullName?: string; phone?: string; line?: string; city?: string; state?: string };
type Order = { id: string; userId: string; status: string; totalKobo: number; shipping: Shipping | null; note: string | null; itemCount: number; createdAt: string; updatedAt: string };
type MessageReply = { id: string; senderRole: 'user' | 'admin'; body: string; isRead: boolean; createdAt: string };
type Message = {
  id: string;
  name: string;
  email: string;
  message: string;
  userId: string | null;
  status: string;
  createdAt: string;
  unreadCount: number;
  productId: string | null;
  productTitle: string | null;
  productSlug: string | null;
  productImage: string | null;
  productPrice: string | null;
  replies: MessageReply[];
};

async function fetchJson<T>(res: Response): Promise<T | null> {
  if (!res.ok) return null;
  return (await res.json()) as T;
}

function statusColor(s: string) {
  if (s === 'delivered') return 'bg-emerald-50 text-emerald-700 border border-emerald-200';
  if (s === 'paid') return 'bg-indigo-50 text-indigo-700 border border-indigo-200';
  if (s === 'shipped') return 'bg-blue-50 text-blue-700 border border-blue-200';
  if (s === 'pending') return 'bg-amber-50 text-amber-700 border border-amber-200';
  if (s === 'cancelled' || s === 'refunded' || s === 'failed') return 'bg-red-50 text-red-600 border border-red-200';
  return 'bg-slate-50 text-slate-600 border border-slate-200';
}

export function AdminOverview() {
  const [ov, setOv] = useState<{ totalSalesKobo: number; orderCount: number; lowStockCount: number } | null>(null);
  const [msgs, setMsgs] = useState<Message[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        setError(null);
        const [a, b, c, d] = await Promise.all([
          fetchJson<{ totalSalesKobo: number; orderCount: number; lowStockCount: number }>(await api.admin.overview.$get()),
          fetchJson<Message[]>(await api.admin.messages.$get()),
          fetchJson<{ products: Product[]; total: number }>(await api.admin.products.$get()),
          fetchJson<Order[]>(await api.admin.orders.$get()),
        ]);
        setOv(a ?? { totalSalesKobo: 0, orderCount: 0, lowStockCount: 0 });
        setMsgs(b ?? []);
        setProducts(c?.products ?? []);
        setOrders(d ?? []);
      } catch {
        setError('Failed to load dashboard data. Please try again.');
      } finally { setLoading(false); }
    })();
  }, []);

  if (loading) return <Spinner />;
  if (error) return (
    <div className="py-16 text-center">
      <p className="text-red-600">{error}</p>
      <button onClick={() => window.location.reload()} className="mt-4 inline-block rounded-xl bg-[#e5b93b] px-6 py-2 font-extrabold text-[#0b1320] hover:bg-[#d4a72c]">Retry</button>
    </div>
  );
  const totalRevenue = ov?.totalSalesKobo ?? 0;
  const activeOrders = orders.filter((o) => o.status === 'pending' || o.status === 'shipped').length;
  const lowStock = ov?.lowStockCount ?? 0;

  return (
    <div className="space-y-6">
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
          <p className="text-sm font-bold mb-1" style={{ color: '#b47d11' }}>Total Revenue</p>
          <p className="text-2xl font-extrabold text-[#0b1320]">{formatPrice(totalRevenue)}</p>
          <p className="mt-1 text-xs text-slate-500">{ov?.orderCount ?? 0} orders completed</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
          <p className="text-sm font-bold mb-1" style={{ color: '#b47d11' }}>Active Orders</p>
          <p className="text-2xl font-extrabold text-[#0b1320]">{String(activeOrders)}</p>
          <p className="mt-1 text-xs text-slate-500">pending or in delivery</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
          <p className="text-sm font-bold mb-1" style={{ color: '#b47d11' }}>Catalog & Low Stock</p>
          <p className="text-2xl font-extrabold text-[#0b1320]">{String(products.length)}</p>
          {lowStock === 0 ? (
            <span className="mt-2 inline-block px-2 py-0.5 rounded text-xs font-bold border bg-emerald-50 text-emerald-600 border-emerald-200">No low-stock items</span>
          ) : (
            <span className="mt-2 inline-block px-2 py-0.5 rounded text-xs font-bold border bg-red-50 text-red-600 border-red-200">{lowStock} low stock</span>
          )}
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
          <p className="text-sm font-bold mb-1" style={{ color: '#b47d11' }}>Customer Inquiries</p>
          <p className="text-2xl font-extrabold text-[#0b1320]">{String(msgs.filter((m) => m.status === 'new').length)}</p>
          <p className="mt-1 text-xs text-slate-500">unread contact-form messages</p>
        </div>
      </div>
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
            <h2 className="text-lg font-bold text-[#0b1320] mb-4 flex items-center gap-2">Recent Orders</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-slate-500 border-b">
                    <th className="p-2 text-left">Order ID</th>
                    <th className="p-2 text-left">Customer</th>
                    <th className="p-2 text-left">Items</th>
                    <th className="p-2 text-left">Total</th>
                    <th className="p-2 text-left">Status</th>
                    <th className="p-2 text-left">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.slice(0, 5).map((o) => (
                    <tr key={o.id} className="border-b">
                      <td className="p-2 font-bold">#{o.id.slice(0, 8)}</td>
                      <td className="p-2">{o.shipping?.fullName ?? 'Customer'}</td>
                      <td className="p-2">{o.itemCount ?? 0}</td>
                      <td className="p-2 font-bold">{formatPrice(o.totalKobo ?? 0)}</td>
                      <td className="p-2"><span className={`rounded-full px-2 py-0.5 text-xs font-bold ${statusColor(o.status)}`}>{o.status}</span></td>
                      <td className="p-2"><button className="text-xs font-bold text-[#e5b93b] underline">Inspect</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
            <h2 className="text-lg font-bold text-[#0b1320] mb-4">Latest Customer Messages</h2>
            <div className="space-y-3">
              {msgs.slice(0, 3).map((m) => (
                <div key={m.id} className="p-3 rounded-xl border border-slate-200 bg-slate-50">
                  <p className="font-bold text-[#0b1320] text-sm">{m.name}</p>
                  <p className="text-xs text-slate-500 mb-1">{m.email}</p>
                  <p className="text-sm text-slate-600 line-clamp-2">{m.message}</p>
                </div>
              ))}
            </div>
          </div>
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
            <h2 className="text-lg font-bold text-[#0b1320] mb-4">Low Stock Watchlist</h2>
            <p className="text-sm text-slate-600">{lowStock === 0 ? 'All products are stocked.' : `${lowStock} products need restocking.`}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
