import { useNavigate } from '@tanstack/react-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ChevronRight,
  Plus,
  Search,
  ShoppingCart,
  Star,
  Trash2,
  User,
  Video,
  X,
  XCircle,
} from 'lucide-react';
import { api } from '../../lib/api';
import { formatPrice } from '../../lib/format';
import { Spinner } from '../../components/ui/Spinner';
import { useUi } from '../../store/ui';

const BADGES = ['None', 'HOT', 'LIMITED', 'CLASSIC', 'EXCLUSIVE', 'NEW'];
type TabId = 'overview' | 'products' | 'orders' | 'messages' | 'members';
const TABS: TabId[] = ['overview', 'products', 'orders', 'messages', 'members'];

type Product = { id: string; title: string; slug: string; brand: string; description: string; tags: string[]; media: { images: string[]; videos: string[] }; priceKobo: number; compareAtKobo: number | null; stockCount: number; collectionId: string | null; isActive: boolean; createdAt: string };
type Shipping = { fullName?: string; phone?: string; line?: string; city?: string; state?: string };
type Order = { id: string; userId: string; status: string; totalKobo: number; shipping: Shipping | null; note: string | null; itemCount: number; createdAt: string; updatedAt: string };
type MessageReply = { id: string; senderRole: 'user' | 'admin'; body: string; createdAt: string };
type Message = {
  id: string;
  name: string;
  email: string;
  message: string;
  userId: string | null;
  status: string;
  createdAt: string;
  productId: string | null;
  productTitle: string | null;
  productSlug: string | null;
  productImage: string | null;
  productPrice: string | null;
  adminReply: string | null;
  repliedAt: string | null;
  replies: MessageReply[];
};
type Me = { id: string; email: string; name?: string; role?: string };
type Member = { id: string; name: string; email: string; role: string; status: string; createdAt: string; phone?: string };

const badgeColors: Record<string, string> = {
  HOT: 'bg-red-600 text-white',
  LIMITED: 'bg-amber-400 text-slate-950',
  CLASSIC: 'bg-[#0b1320] text-white',
  EXCLUSIVE: 'bg-[#b47d11] text-white',
  NEW: 'bg-[#e5b93b] text-[#0b1320]',
};

function statusColor(s: string) {
  if (s === 'delivered') return 'bg-emerald-50 text-emerald-700 border border-emerald-200';
  if (s === 'paid') return 'bg-indigo-50 text-indigo-700 border border-indigo-200';
  if (s === 'shipped') return 'bg-blue-50 text-blue-700 border border-blue-200';
  if (s === 'pending') return 'bg-amber-50 text-amber-700 border border-amber-200';
  if (s === 'cancelled' || s === 'refunded' || s === 'failed') return 'bg-red-50 text-red-600 border border-red-200';
  return 'bg-slate-50 text-slate-600 border border-slate-200';
}

function pct(actual: number | null, selling: number) {
  if (!actual || actual <= 0 || actual === selling) return null;
  const diff = Math.abs((selling - actual) / actual);
  if (diff > 2) return null;
  return Math.round(((selling - actual) / actual) * 100);
}

export function Admin() {
  const navigate = useNavigate();
  const [tab, setTab] = useState<TabId>('overview');
  const [me, setMe] = useState<Me | null>(null);
  const [loading, setLoading] = useState(true);
  const notify = useUi((s) => s.notify);

  useEffect(() => {
    (async () => {
      try {
        const res = await api.me.$get();
        if (res.ok) {
          const data: Me = await res.json();
          setMe(data);
          if (data.role !== 'admin') navigate({ to: '/' });
        } else {
          navigate({ to: '/login', search: { redirect: '/admin' } });
        }
      } catch {
        navigate({ to: '/login', search: { redirect: '/admin' } });
      } finally { setLoading(false); }
    })();
  }, [navigate]);

  if (loading) return <Spinner />;
  if (!me) return <div className="py-16 text-center">Access denied.</div>;

  return (
    <div className="space-y-0">
      <section className="bg-[#0b1320] border-b border-white/10 w-full">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4 py-6 border-b border-white/10">
            <div className="flex flex-col gap-1">
              <p className="text-xs font-bold uppercase tracking-widest text-[#b4860b]">ADMIN CONTROL PANEL</p>
              <h1 className="text-2xl font-black text-white tracking-tight">HBstudio Store Command</h1>
            </div>
            <div className="flex items-center gap-3">
              <p className="text-sm text-slate-300">{new Date().toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}</p>
            </div>
          </div>
          <nav className="flex items-center gap-2 overflow-x-auto pb-2 no-scrollbar">
            {TABS.map((t) => {
              const label = t === 'overview' ? 'Overview' : t === 'products' ? 'Products' : t === 'orders' ? 'Orders' : t === 'messages' ? 'Messages' : 'Members';
              const active = tab === t;
              return (
                <button
                  key={t}
                  onClick={() => setTab(t)}
                  className={`shrink-0 whitespace-nowrap px-4 py-2 rounded-xl text-xs font-semibold transition-colors ${active ? 'bg-[#e5b93b] text-[#0b1320]' : 'bg-white/5 text-slate-300 hover:bg-white/10 border border-white/10'}`}
                >
                  {label}
                </button>
              );
            })}
          </nav>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-6 py-10">
        {tab === 'overview' && <OverviewTab onNotify={notify} />}
        {tab === 'products' && <ProductsTab onNotify={notify} />}
        {tab === 'orders' && <OrdersTab />}
        {tab === 'messages' && <MessagesTab />}
        {tab === 'members' && <MembersTab me={me} />}
      </div>
    </div>
  );
}

async function fetchJson<T>(res: Response): Promise<T | null> {
  if (!res.ok) return null;
  return (await res.json()) as T;
}

function OverviewTab({ onNotify }: { onNotify: (s: string) => void }) {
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
          fetchJson<Product[]>(await api.admin.products.$get()),
          fetchJson<Order[]>(await api.admin.orders.$get()),
        ]);
        setOv(a ?? { totalSalesKobo: 0, orderCount: 0, lowStockCount: 0 });
        setMsgs(b ?? []);
        setProducts(c ?? []);
        setOrders(d ?? []);
      } catch {
        setError('Failed to load dashboard data. Please try again.');
      } finally { setLoading(false); }
    })();
  }, [onNotify]);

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
        <KpiCard label="Total Revenue" value={formatPrice(totalRevenue)} sub={`${ov?.orderCount ?? 0} orders completed`} color="#b47d11" />
        <KpiCard label="Active Orders" value={String(activeOrders)} sub="pending or in delivery" color="#b47d11" />
        <KpiCard label="Catalog & Low Stock" value={String(products.length)} sub={lowStock === 0 ? 'No low-stock items' : `${lowStock} low stock`} color="#b47d11" badge={lowStock > 0 ? 'bg-red-50 text-red-600 border-red-200' : 'bg-emerald-50 text-emerald-600 border-emerald-200'} />
        <KpiCard label="Customer Inquiries" value={String(msgs.filter((m) => m.status === 'new').length)} sub="unread contact-form messages" color="#b47d11" />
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

function KpiCard({ label, value, sub, color, badge }: { label: string; value: string; sub: string; color: string; badge?: string }) {
  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
      <p className={`text-sm font-bold mb-1 ${color}`}>{label}</p>
      <p className="text-2xl font-extrabold text-[#0b1320]">{value}</p>
      {badge && <span className={`mt-2 inline-block px-2 py-0.5 rounded text-xs font-bold border ${badge}`}>{sub}</span>}
      {!badge && <p className="mt-1 text-xs text-slate-500">{sub}</p>}
    </div>
  );
}

function ProductsTab({ onNotify }: { onNotify: (s: string) => void }) {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [stockFilter, setStockFilter] = useState<string>('all');
  const [modal, setModal] = useState<'add' | 'edit' | null>(null);
  const [editId, setEditId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({
    title: '', slug: '', brand: '', description: '', tags: '', status: 'None', stock: '10',
    price: '', compareAt: '', images: [''], videos: [''],
  });

  useEffect(() => {
    (async () => {
      try {
        setError(null);
        const p = await fetchJson<Product[]>(await api.admin.products.$get());
        setProducts(p ?? []);
      } catch { setError('Failed to load products.'); } finally { setLoading(false); }
    })();
  }, []);

  const filtered = products.filter((p) => {
    const matchQ = p.title.toLowerCase().includes(q.toLowerCase()) || p.brand.toLowerCase().includes(q.toLowerCase());
    if (!matchQ) return false;
    if (statusFilter !== 'all' && (p.tags?.[0] ?? '').toUpperCase() !== statusFilter) return false;
    if (stockFilter === 'instock' && p.stockCount <= 0) return false;
    if (stockFilter === 'low' && (p.stockCount > 5 || p.stockCount <= 0)) return false;
    if (stockFilter === 'out' && p.stockCount > 0) return false;
    return true;
  });

  const openEdit = (p: Product) => {
    setEditId(p.id);
    setForm({
      title: p.title, slug: p.slug, brand: p.brand, description: p.description ?? '',
      tags: (p.tags ?? []).join(', '), status: (p.tags ?? [])[0] ?? 'None', stock: String(p.stockCount),
      price: String((p.priceKobo ?? 0) / 100), compareAt: p.compareAtKobo ? String(p.compareAtKobo / 100) : '',
      images: (p.media?.images ?? []).slice(), videos: (p.media?.videos ?? []).slice(),
    });
    setModal('edit');
  };

  const remove = async (id: string) => {
    if (!confirm('Delete this product?')) return;
    const res = await api.admin.products[':id'].$delete({ param: { id } });
    if (res.ok) {
      setProducts(products.filter((p) => p.id !== id));
      onNotify('Product deleted');
    } else { setError('Failed to delete product.'); }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const priceKobo = Math.round(Number(form.price) * 100);
      const compareAtKobo = form.compareAt ? Math.round(Number(form.compareAt) * 100) : null;
      const tags = form.tags.split(',').map((t) => t.trim()).filter(Boolean);
      const media = { images: form.images.filter((s: string) => s), videos: form.videos.filter((s: string) => s) };
      if (modal === 'edit' && editId) {
        await api.admin.products[':id'].$patch({ param: { id: editId }, json: { ...form, priceKobo, compareAtKobo, stockCount: Number(form.stock) || 0, tags, media } });
        setProducts(products.map((p) => (p.id === editId ? { ...p, ...form } as unknown as Product : p)));
      } else {
        await api.admin.products.$post({ json: { ...form, priceKobo, compareAtKobo, stockCount: Number(form.stock) || 0, tags, media } });
      }
      setModal(null);
      setLoading(true);
      const res = await api.admin.products.$get();
      if (res.ok) { setProducts(await res.json()); onNotify('Product saved'); }
      setLoading(false);
    } catch { setError('Failed to save product.'); } finally { setSaving(false); }
  };

  if (loading) return <Spinner />;
  if (error) return <div className="py-16 text-center">{error}</div>;

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" aria-hidden="true" />
          <input placeholder="Search by product name, brand, or tag..." value={q} onChange={(e) => setQ(e.target.value)} className="pl-9 w-full rounded-xl border border-slate-200 bg-slate-50 p-2 sm:p-3" />
        </div>
        <div className="flex gap-2 flex-wrap items-start sm:items-center">
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm">
            <option value="all">All Status Badges</option>
            {BADGES.map((b) => <option key={b} value={b}>{b}</option>)}
          </select>
          <select value={stockFilter} onChange={(e) => setStockFilter(e.target.value)} className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm">
            <option value="all">Stock Status</option>
            <option value="instock">In Stock</option>
            <option value="low">Low Stock</option>
            <option value="out">Out of Stock</option>
          </select>
          <button onClick={() => { setForm({ title: '', slug: '', brand: '', description: '', tags: '', status: 'None', stock: '10', price: '', compareAt: '', images: [''], videos: [''] }); setEditId(null); setModal('add'); }} className="rounded-full bg-[#e5b93b] px-5 py-2 text-sm font-bold text-[#0b1320] hover:bg-[#d4a72c]">
            <Plus className="h-3.5 w-3.5 mr-1.5" /> Add New Product
          </button>
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b text-slate-500">
              <th className="p-3 text-left">Product</th>
              <th className="p-3 text-left">Badge</th>
              <th className="p-3 text-left">Pricing</th>
              <th className="p-3 text-left">Stock</th>
              <th className="p-3 text-left">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((p) => {
              const tag = (p.tags ?? [])[0];
              const actual = p.compareAtKobo ?? null;
              const selling = p.priceKobo ?? 0;
              const pc = pct(actual, selling);
              return (
                <tr key={p.id} className="border-b group">
                  <td className="p-3">
                    <div className="flex items-center gap-3">
                      <img src={(p.media?.images ?? [''])[0]} className="w-12 h-12 rounded-xl object-cover" alt="" />
                      <div>
                        <p className="font-bold text-[#0b1320]">{p.title}</p>
                        {tag && <p className={`text-xs font-bold ${tag === 'HOT' ? 'text-red-600' : tag === 'LIMITED' ? 'text-amber-600' : tag === 'CLASSIC' ? 'text-[#0b1320]' : tag === 'EXCLUSIVE' ? 'text-[#b47d11]' : 'text-emerald-600'}`}>{tag}</p>}
                        <p className="text-xs text-slate-500">{p.brand}</p>
                        {p.media?.videos?.length && <span className="mt-1 flex items-center gap-1 text-xs text-[#b47d11]"><Video className="h-3 w-3" /> Video attached</span>}
                      </div>
                    </div>
                  </td>
                  <td className="p-3">
                    {tag ? <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold ${badgeColors[tag.toUpperCase()] || 'bg-slate-200 text-slate-600'}`}>{tag}</span> : <span className="text-xs text-slate-400">—</span>}
                  </td>
                  <td className="p-3">
                    <p className="font-bold text-[#0b1320]">{formatPrice(selling)}</p>
                    {actual && actual > selling && <p className="text-xs line-through text-slate-400">{formatPrice(actual)}</p>}
                    {pc !== null && <span className={`text-[10px] font-bold ${pc < 0 ? 'text-red-600' : 'text-emerald-600'}`}>{pc < 0 ? `-${Math.abs(pc)}%` : `+${pc}%`}</span>}
                  </td>
                  <td className="p-3">
                    <span className={`px-2 py-0.5 rounded text-xs font-bold ${p.stockCount <= 0 ? 'bg-red-50 text-red-600' : p.stockCount <= 5 ? 'bg-amber-50 text-amber-700' : 'bg-emerald-50 text-emerald-600'}`}>
                      {p.stockCount <= 0 ? 'Out of Stock' : p.stockCount <= 5 ? `Low: ${p.stockCount}` : `In Stock: ${p.stockCount}`}
                    </span>
                  </td>
                  <td className="p-3">
                    <div className="flex items-center gap-2">
                      <button onClick={() => openEdit(p)} className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100" title="Edit"><User className="h-4 w-4" /></button>
                      <button
                        onClick={() => {
                          (async () => {
                            const r = await api.admin.products[':id'].$patch({ param: { id: p.id }, json: { stockCount: p.stockCount <= 0 ? 10 : 0 } });
                            if (r.ok) { const updated: Product = await r.json(); setProducts(products.map(x => x.id === p.id ? updated : x)); onNotify('Stock toggled'); }
                          })();
                        }}
                        className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100" title="Toggle Stock"
                      >
                        {p.stockCount <= 0 ? <ShoppingCart className="h-4 w-4 text-slate-400" /> : <Star className="h-4 w-4 text-[#b47d11]" />}
                      </button>
                      <button onClick={() => remove(p.id)} className="p-1.5 rounded-lg text-red-600 hover:bg-red-50" title="Delete"><Trash2 className="h-4 w-4" /></button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {modal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4" onClick={() => setModal(null)}>
          <div className="bg-white rounded-3xl shadow-2xl overflow-hidden max-w-2xl w-full max-h-[90vh] flex flex-col" onClick={(e) => e.stopPropagation()}>
            <div className="p-5 border-b border-slate-200 flex items-center justify-between">
              <h2 className="font-black text-[#0b1320]">{modal === 'add' ? 'Add New Product' : 'Edit Product'}</h2>
              <button onClick={() => setModal(null)} className="p-1 hover:bg-slate-100 rounded-full"><X className="h-5 w-5" /></button>
            </div>
            <div className="p-6 overflow-y-auto">
              <form onSubmit={submit} className="space-y-5">
                <div>
                  <label className="block text-sm font-bold text-[#0b1320] mb-1">Product Title *</label>
                  <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="w-full rounded-xl border border-slate-200 p-2" required />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-bold text-[#0b1320] mb-1">URL Slug</label>
                    <input value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} className="w-full rounded-xl border border-slate-200 p-2" />
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-[#0b1320] mb-1">Brand Name</label>
                    <input value={form.brand} onChange={(e) => setForm({ ...form, brand: e.target.value })} className="w-full rounded-xl border border-slate-200 p-2" />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-bold text-[#0b1320] mb-1">Stock Quantity</label>
                  <input type="number" value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} className="w-full rounded-xl border border-slate-200 p-2" required />
                </div>
                <div>
                  <label className="block text-sm font-bold text-[#0b1320] mb-1">Multi-Image Gallery (URLs)</label>
                  <div className="grid gap-2 grid-cols-2 sm:grid-cols-4 max-h-48 overflow-y-auto p-2 border border-slate-200 rounded-xl">
                    {form.images.map((img: string, i: number) => (
                      <div key={i} className="relative group">
                        <img src={img} className="w-full h-16 rounded-lg object-cover opacity-80 group-hover:opacity-100" alt="" />
                        <button type="button" onClick={() => setForm({ ...form, images: form.images.filter((_, j) => j !== i) })} className="absolute top-1 right-1 bg-red-500 text-white rounded-full p-1"><X className="h-3 w-3" /></button>
                      </div>
                    ))}
                  </div>
                  <div className="flex items-center gap-2 mt-2">
                    <input placeholder="Add image URL..." className="flex-1 rounded-xl border border-slate-200 p-2" onBlur={(e) => {
                      const val = (e.target as HTMLInputElement).value;
                      setForm((f) => ({ ...f, images: val ? [...f.images, val] : f.images.filter((_, j) => j !== f.images.length - 1) }));
                    }} />
                    <button type="button" className="px-2 text-[#b47d11] text-sm font-bold">+</button>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-bold text-[#0b1320] mb-1">Optional Product Video (URL)</label>
                  <div className="flex gap-2">
                    <input placeholder="https://.../demo.mp4" value={form.videos[0] ?? ''} onChange={(e) => setForm({ ...form, videos: [e.target.value] })} className="flex-1 rounded-xl border border-slate-200 p-2" />
                    <button type="button" disabled={!form.videos[0]} onClick={() => setForm({ ...form, videos: [] })} className="px-3 py-2 rounded-lg bg-slate-100 text-red-600 text-sm font-bold disabled:opacity-50">Remove</button>
                  </div>
                  <p className="text-xs text-slate-500 mt-1">Supports direct .mp4 video URLs.</p>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-bold text-[#0b1320] mb-1">Actual Price (Compare-at) ₦</label>
                    <input type="number" step="0.01" value={form.compareAt} onChange={(e) => setForm({ ...form, compareAt: e.target.value })} className="w-full rounded-xl border border-slate-200 p-2" />
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-[#0b1320] mb-1">Selling Price ₦</label>
                    <input type="number" step="0.01" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} className="w-full rounded-xl border border-slate-200 p-2" required />
                  </div>
                </div>
                {form.compareAt && form.price && Number(form.compareAt) > 0 && (
                  <p className={`text-sm font-bold ${Number(form.price) < Number(form.compareAt) ? 'text-red-600' : 'text-emerald-600'}`}>
                    {(() => {
                      const cp = Number(form.compareAt ?? '');
                      const sp = Number(form.price ?? '');
                      const d = pct(cp, sp) ?? 0;
                      return `${d < 0 ? '-' : '+'}${Math.abs(d)}%`;
                    })()}
                  </p>
                )}
                <div>
                  <label className="block text-sm font-bold text-[#0b1320] mb-1">Rich Product Description</label>
                  <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full rounded-xl border border-slate-200 p-2 min-h-[120px]" placeholder="Describe the product…" />
                </div>
                <button disabled={saving} className="w-full rounded-full bg-[#e5b93b] px-6 py-2.5 font-extrabold text-[#0b1320] hover:bg-[#d4a72c] disabled:opacity-50">
                  {saving ? 'Saving…' : modal === 'add' ? 'Create Product' : 'Update Product'}
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function OrdersTab() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tabFilter, setTabFilter] = useState<'all' | 'pending' | 'paid' | 'shipped' | 'delivered' | 'failed'>('all');
  const [q, setQ] = useState('');
  const [drawer, setDrawer] = useState<Order | null>(null);
  const pollingInterval = useRef<number | null>(null);

  const fetchOrders = async () => {
    try {
      setError(null);
      const res = await api.admin.orders.$get();
      if (res.ok) { setOrders((await res.json()) as Order[]); } else { setError('Failed to load orders.'); }
    } catch { setError('Failed to load orders.'); }
  };

  useEffect(() => {
    let cancelled = false;
    (async () => {
      await fetchOrders();
      if (!cancelled) setLoading(false);
    })();
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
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
  }, []);

  const matchStatus = (o: Order) => {
    if (tabFilter === 'all') return true;
    if (tabFilter === 'pending') return o.status === 'pending';
    if (tabFilter === 'paid') return o.status === 'paid';
    if (tabFilter === 'shipped') return o.status === 'shipped';
    if (tabFilter === 'delivered') return o.status === 'delivered';
    return o.status === 'cancelled' || o.status === 'refunded' || o.status === 'failed';
  };
  const filtered = orders.filter((o) => matchStatus(o) && (o.shipping?.fullName?.toLowerCase().includes(q.toLowerCase()) || o.id.slice(0, 8).includes(q.toUpperCase())));

  const setStatus = async (id: string, status: 'pending' | 'paid' | 'shipped' | 'delivered' | 'refunded' | 'cancelled') => {
    const res = await api.admin.orders[':id'].status.$patch({ param: { id }, json: { status } });
    if (res.ok) {
      const updated: Order = (await res.json()) as unknown as Order;
      setOrders(orders.map((o) => o.id === id ? updated : o));
      setDrawer(null);
    } else { setError('Failed to update order status.'); }
  };

  if (loading) return <Spinner />;
  if (error) return <div className="py-16 text-center">{error}</div>;

  const tabLabel = (t: string) => t === 'all' ? 'All' : t === 'pending' ? 'Pending' : t === 'paid' ? 'Paid' : t === 'shipped' ? 'In Delivery' : t === 'delivered' ? 'Delivered' : 'Failed';

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
        <div className="flex gap-2 overflow-x-auto overflow-hidden pb-2 no-scrollbar">
          {(['all', 'pending', 'paid', 'shipped', 'delivered', 'failed'] as const).map((t) => {
            const active = tabFilter === t;
            const count = filtered.filter((o) => matchStatus(o)).length;
            return (
              <button key={t} onClick={() => setTabFilter(t)} className={`shrink-0 whitespace-nowrap px-3 py-1.5 rounded-full text-sm font-bold ${active ? 'bg-[#e5b93b] text-[#0b1320]' : 'bg-slate-100 text-slate-600'}`}>
                {tabLabel(t)} ({count})
              </button>
            );
          })}
        </div>
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" aria-hidden="true" />
          <input placeholder="Search by Order ID, Customer Name, Phone, or State" value={q} onChange={(e) => setQ(e.target.value)} className="pl-9 w-full rounded-xl border border-slate-200 bg-slate-50 p-2 sm:p-3" />
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b text-slate-500">
              <th className="p-3 text-left">Order ID</th>
              <th className="p-3 text-left">Date</th>
              <th className="p-3 text-left">Customer</th>
              <th className="p-3 text-left">Destination</th>
              <th className="p-3 text-left">Items</th>
              <th className="p-3 text-left">Total</th>
              <th className="p-3 text-left">Status</th>
              <th className="p-3 text-left">Action</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((o) => (
              <tr key={o.id} className="border-b group hover:bg-slate-50 cursor-pointer" onClick={() => setDrawer(o)}>
                <td className="p-3 font-bold">#{o.id.slice(0, 8)}</td>
                <td className="p-3 text-slate-600">{new Date(o.createdAt).toLocaleString()}</td>
                <td className="p-3">{o.shipping?.fullName ?? 'Customer'}</td>
                <td className="p-3 text-slate-600">{o.shipping?.city ?? '—'}, {o.shipping?.state ?? '—'}</td>
                <td className="p-3 text-slate-600">{o.itemCount ?? 0} item(s)</td>
                <td className="p-3 font-bold">{formatPrice(o.totalKobo ?? 0)}</td>
                <td className="p-3"><span className={`rounded-full px-2 py-0.5 text-xs font-bold ${statusColor(o.status)}`}>{o.status}</span></td>
                <td className="p-3"><ChevronRight className="h-4 w-4 text-slate-400" /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {drawer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4" onClick={() => setDrawer(null)}>
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col" onClick={(e) => e.stopPropagation()}>
            <div className="p-5 border-b border-slate-200 flex items-center justify-between">
              <h2 className="font-black text-[#0b1320]">Order #{drawer.id.slice(0, 8)}</h2>
              <button onClick={() => setDrawer(null)} className="p-1 hover:bg-slate-100 rounded-full"><X className="h-5 w-5" /></button>
            </div>
            <div className="p-6 overflow-y-auto">
              <div className="space-y-5">
                <div>
                  <p className="font-bold text-[#0b1320]">Customer</p>
                  <p className="text-sm text-slate-600">{drawer.shipping?.fullName}</p>
                  <p className="text-sm text-slate-600">{drawer.shipping?.phone}</p>
                </div>
                <div className="bg-slate-50 rounded-xl p-4">
                  <p className="font-bold text-[#0b1320] mb-2">Delivery Address</p>
                  <p className="text-sm">{drawer.shipping?.line}</p>
                  <p className="text-sm">{drawer.shipping?.city}, {drawer.shipping?.state}</p>
                  <p className="text-sm text-slate-600">Note: {drawer.note ?? 'None'}</p>
                </div>
                <div className="bg-[#0b1320] text-white rounded-xl p-4">
                  <p className="font-bold">Total</p>
                  <p className="text-2xl font-extrabold">{formatPrice(drawer.totalKobo ?? 0)}</p>
                </div>
                <div>
                  <p className="font-bold text-[#0b1320] mb-2">Fulfillment</p>
                  <p className="text-sm text-slate-600 mb-3">Current status: <span className={`font-bold ${statusColor(drawer.status)}`}>{drawer.status}</span></p>
                  {drawer.status === 'paid' && (
                    <button onClick={() => setStatus(drawer.id, 'shipped')} className="rounded-lg bg-[#e5b93b] px-4 py-2 font-bold text-[#0b1320] hover:bg-[#d4a72c] mr-2">Dispatch (Mark In Delivery)</button>
                  )}
                  {drawer.status === 'pending' && (
                    <>
                      <button onClick={() => setStatus(drawer.id, 'shipped')} className="rounded-lg bg-[#e5b93b] px-4 py-2 font-bold text-[#0b1320] hover:bg-[#d4a72c] mr-2">Dispatch Order (Mark In Delivery)</button>
                      <button onClick={() => setStatus(drawer.id, 'cancelled')} className="rounded-lg border border-red-200 px-4 py-2 font-bold text-red-600 hover:bg-red-50">Mark as Failed</button>
                    </>
                  )}
                  {drawer.status === 'shipped' && (
                    <button onClick={() => setStatus(drawer.id, 'delivered')} className="rounded-lg bg-[#e5b93b] px-4 py-2 font-bold text-[#0b1320] hover:bg-[#d4a72c]">Mark as Delivered</button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function MessagesTab() {
  const [msgs, setMsgs] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState<Message | null>(null);
  const [reply, setReply] = useState('');
  const [sending, setSending] = useState(false);
  const pollingInterval = useRef<number | null>(null);

  const load = useCallback(async (): Promise<Message[] | null> => {
    try {
      setError(null);
      const res = await api.admin.messages.$get();
      if (!res.ok) {
        setError('Failed to load messages.');
        return null;
      }
      const data = (await res.json()) as Message[];
      setMsgs(data);
      return data;
    } catch {
      setError('Failed to load messages.');
      return null;
    }
  }, []);

  useEffect(() => {
    (async () => {
      await load();
      setLoading(false);
    })();
  }, [load]);

  useEffect(() => {
    const start = () => {
      if (pollingInterval.current !== null) return;
      pollingInterval.current = window.setInterval(() => {
        if (document.visibilityState === 'visible') {
          void load();
        }
      }, 5000);
    };
    const stop = () => {
      if (pollingInterval.current !== null) {
        window.clearInterval(pollingInterval.current);
        pollingInterval.current = null;
      }
    };
    const onVisibility = () => {
      if (document.visibilityState === 'visible') start();
      else stop();
    };
    onVisibility();
    window.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('visibilitychange', onVisibility);
      stop();
    };
  }, [load]);

  const sendReply = async () => {
    if (sending) return;
    if (!open || !reply.trim()) return;
    setSending(true);
    try {
      const res = await api.admin.messages[':id'].reply.$patch({ param: { id: open.id }, json: { adminReply: reply.trim() } });
      if (!res.ok) {
        setError('Failed to send reply.');
        return;
      }
      const fresh = await load();
      if (fresh) setOpen(fresh.find((m) => m.id === open.id) ?? null);
      setReply('');
    } catch {
      setError('Failed to send reply.');
    } finally {
      setSending(false);
    }
  };

  const markRead = async (id: string) => {
    try {
      await api.admin.messages[':id'].status.$patch({ param: { id }, json: { status: 'read' } });
    } catch {
      // ignore
    }
    await load();
  };

  const closeChat = async (id: string) => {
    if (!window.confirm('Close this conversation?')) return;
    try {
      await api.admin.messages[':id'].close.$patch({ param: { id } });
      await load();
      setOpen(null);
    } catch {
      setError('Failed to close conversation.');
    }
  };

  const deleteThread = async (id: string) => {
    if (!window.confirm('Delete this conversation thread?')) return;
    try {
      await api.admin.messages[':id'].$delete({ param: { id } });
      await load();
      setOpen(null);
    } catch {
      setError('Failed to delete conversation.');
    }
  };

  if (loading) return <Spinner />;
  if (error) return <div className="py-16 text-center">{error}</div>;

  return (
    <div className="flex flex-col lg:flex-row gap-6 h-[70vh]">
      <div className="lg:w-1/3 border-r border-slate-200 flex flex-col min-w-0">
        <div className="p-4 border-b border-slate-200 flex items-center gap-2">
          <h2 className="text-lg font-bold text-[#0b1320]">Inbox</h2>
          <span className={`rounded-full px-2 py-0.5 text-xs font-bold bg-amber-50 text-amber-700`}>{msgs.filter((m) => m.status === 'new' || m.status === 'open').length} unread</span>
        </div>
        <div className="overflow-y-auto">
          {msgs.length === 0 ? <p className="p-5 text-center text-slate-500">No messages.</p> : (
            <div className="space-y-1">
              {msgs.map((m) => {
                const allMessages = [
                  { body: m.message, createdAt: m.createdAt },
                  ...m.replies.map((r) => ({ body: r.body, createdAt: r.createdAt })),
                  ...(m.adminReply && m.repliedAt ? [{ body: m.adminReply, createdAt: m.repliedAt }] : []),
                ].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
                const snippet = allMessages[0]?.body ?? m.message;
                const isUnread = m.status === 'new' || m.status === 'open';
                return (
                  <button
                    key={m.id}
                    onClick={() => { setOpen(m); void markRead(m.id); }}
                    className={`w-full p-4 text-left border-b border-slate-100 hover:bg-slate-50 flex justify-between items-start gap-3 ${isUnread ? 'border-l-4 border-[#e5b93b]' : ''}`}
                  >
                    <div className="min-w-0 flex-1">
                      <p className="font-bold text-[#0b1320]">{m.name}</p>
                      <p className="text-xs text-slate-500 truncate">{m.email}</p>
                      {m.productTitle && <p className="text-xs text-[#b47d11] font-bold mt-1">Re: {m.productTitle}</p>}
                      <p className="text-sm text-slate-600 line-clamp-1 mt-1">{snippet}</p>
                    </div>
                    <span className={`text-xs font-bold rounded-full px-2 py-0.5 shrink-0 ${isUnread ? 'bg-amber-50 text-amber-700' : 'bg-slate-200 text-slate-600'}`}>{isUnread ? 'Unread' : 'Read'}</span>
                    {m.status === 'closed' && <span className="bg-slate-100 text-slate-500 text-[10px] font-bold uppercase px-2 py-0.5 rounded-full">Closed</span>}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
      <div className="flex-1 bg-white border border-slate-200 rounded-2xl shadow-sm p-6 min-w-0">
        {open ? (
          <div className="flex flex-col h-full">
            <div className="mb-4">
              <h2 className="text-lg font-bold text-[#0b1320] mb-1">{open.name}</h2>
              <p className="text-sm text-slate-600 mb-2">{open.email}</p>
              {open.productTitle && (
                <p className="text-xs text-[#b47d11] font-bold mb-2">Product inquiry: {open.productTitle}</p>
              )}
              {open.status === 'closed' && (
                <span className="bg-slate-100 text-slate-500 text-[10px] font-bold uppercase px-2 py-0.5 rounded-full">Closed</span>
              )}
            </div>
            <div className="flex-1 overflow-y-auto space-y-4 pr-1">
              {[
                { id: `root-${open.id}`, senderRole: 'user' as const, body: open.message, createdAt: open.createdAt },
                ...open.replies,
                ...(open.adminReply ? [{ id: `admin-${open.id}`, senderRole: 'admin' as const, body: open.adminReply, createdAt: open.repliedAt ?? open.createdAt }] : []),
              ]
                .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
                .map((r) => {
                  const isAdmin = r.senderRole === 'admin';
                  return (
                    <div key={r.id} className={`flex flex-col gap-1 ${isAdmin ? 'items-start' : 'items-end'}`}>
                      <p className="text-[10px] font-bold text-slate-500 uppercase">
                        {isAdmin ? 'HBstudio' : 'Customer'} · {new Date(r.createdAt).toLocaleString()}
                      </p>
                      <div className={`max-w-[85%] ${isAdmin ? 'self-start' : 'self-end'}`}>
                        <div className={`rounded-2xl p-3 text-sm leading-relaxed ${isAdmin ? 'bg-emerald-50 text-emerald-900 border border-emerald-200 rounded-tl-none' : 'bg-slate-100 text-slate-800 rounded-tr-none'}`}>
                          {r.body}
                        </div>
                      </div>
                    </div>
                  );
                })}
              {open.replies.length === 0 && !open.adminReply && (
                <p className="text-sm text-slate-500">No replies yet.</p>
              )}
            </div>
            <div className="mt-auto border-t border-slate-200 pt-4">
              {open.status === 'closed' ? (
                <div className="bg-slate-50 border-t border-slate-200 p-4 text-center text-xs text-slate-500">
                  This conversation has been closed. Need help with something else? Reach out via our Contact form or inquire on any product.
                </div>
              ) : (
                <>
                  <textarea value={reply} onChange={(e) => setReply(e.target.value)} placeholder="Type your reply…" className="w-full rounded-xl border border-slate-200 p-3 min-h-[80px] focus:ring-0" />
                  <div className="mt-2 flex gap-2">
                    <button onClick={sendReply} disabled={sending || !reply.trim()} className="flex-1 rounded-xl bg-[#e5b93b] px-6 py-2.5 font-extrabold text-[#0b1320] hover:bg-[#d4a72c] disabled:opacity-50 min-h-[44px]">
                      {sending ? 'Sending…' : 'Send Reply'}
                    </button>
                    <button onClick={() => setOpen(null)} className="px-4 py-2 rounded-lg border border-slate-200 text-sm font-bold text-[#0b1320] hover:bg-slate-50">Close</button>
                    <button onClick={() => closeChat(open.id)} className="px-3 py-1.5 rounded-lg border border-slate-300 hover:border-red-300 hover:text-red-600 text-xs font-semibold text-slate-600 transition-colors flex items-center gap-1">
                      <XCircle className="h-3.5 w-3.5" /> Close Chat
                    </button>
                    <button onClick={() => deleteThread(open.id)} className="p-1.5 text-slate-400 hover:text-rose-600 transition-colors" aria-label="Delete conversation">
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        ) : (
          <div className="flex h-full items-center justify-center text-slate-500">Select a message to read.</div>
        )}
      </div>
    </div>
  );
}

function MembersTab({ me }: { me: Me }) {
  const [users, setUsers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState('');
  const [savingRole, setSavingRole] = useState<{ [id: string]: boolean }>({});

  useEffect(() => {
    (async () => {
      try {
        setError(null);
        const res = await api.admin.users.$get();
        if (res.ok) { setUsers(await res.json()); } else { setError('Failed to load members.'); }
      } catch { setError('Failed to load members.'); } finally { setLoading(false); }
    })();
  }, []);

  const filtered = users.filter((u) => u.name.toLowerCase().includes(q.toLowerCase()) || u.email.toLowerCase().includes(q.toLowerCase()));

  const toggleRole = async (u: Member) => {
    if (u.id === me.id) return;
    const newRole = u.role === 'admin' ? 'customer' : 'admin';
    setSavingRole((prev) => ({ ...prev, [u.id]: true }));
    try {
      const res = await api.admin.users[':id'].role.$patch({ param: { id: u.id }, json: { role: newRole } });
      if (res.ok) {
        setUsers(users.map((x) => x.id === u.id ? { ...x, role: newRole } : x));
      } else { setError('Failed to update role.'); }
    } finally {
      const rest = { ...savingRole }; delete rest[u.id]; setSavingRole(rest);
    }
  };

  if (loading) return <Spinner />;
  if (error) return <div className="py-16 text-center">{error}</div>;

  return (
    <div className="space-y-5">
      <div className="flex gap-4">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" aria-hidden="true" />
          <input placeholder="Search members by name or email..." value={q} onChange={(e) => setQ(e.target.value)} className="pl-9 w-full rounded-xl border border-slate-200 bg-slate-50 p-2 sm:p-3" />
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b text-slate-500">
              <th className="p-3 text-left">Member</th>
              <th className="p-3 text-left">Email</th>
              <th className="p-3 text-left">Role</th>
              <th className="p-3 text-left">Joined</th>
              <th className="p-3 text-left">Action</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((u) => (
              <tr key={u.id} className="border-b">
                <td className="p-3 font-bold">{u.name}</td>
                <td className="p-3">{u.email}</td>
                <td className="p-3"><span className={`rounded-full px-2 py-0.5 text-xs font-bold ${u.role === 'admin' ? 'bg-amber-50 text-amber-700 border border-amber-200' : 'bg-slate-100 text-slate-600 border border-slate-200'}`}>{u.role}</span></td>
                <td className="p-3 text-slate-600">{new Date(u.createdAt).toLocaleDateString()}</td>
                <td className="p-3">
                  <button
                    onClick={() => toggleRole(u)}
                    disabled={savingRole[u.id] || u.id === me.id}
                    className={`w-full py-1.5 rounded-lg text-xs font-bold transition-colors ${u.role === 'admin' ? 'bg-red-50 text-red-600 border border-red-200 hover:bg-red-100' : 'bg-[#e5b93b] text-[#0b1320] hover:bg-[#d4a72c]'}`}
                  >
                    {savingRole[u.id] ? 'Saving…' : u.role === 'admin' ? 'Revoke Admin' : 'Make Admin'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
