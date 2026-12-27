import { useNavigate } from '@tanstack/react-router';
import { useEffect, useState } from 'react';
import {
  ArrowRight,
  ChevronRight,
  Plus,
  Search,
  ShoppingCart,
  Star,
  Trash2,
  User,
  Video,
  X,
} from 'lucide-react';
import { api } from '../../lib/api';
import { formatPrice } from '../../lib/format';
import { Spinner } from '../../components/ui/Spinner';
import { useUi } from '../../store/ui';

const BADGES = ['None', 'HOT', 'LIMITED', 'CLASSIC', 'EXCLUSIVE', 'NEW'];
type TabId = 'overview' | 'products' | 'orders' | 'collections' | 'messages' | 'customers';
const TABS: TabId[] = ['overview', 'products', 'orders', 'collections', 'messages', 'customers'];

type Product = { id: string; title: string; slug: string; brand: string; description: string; tags: string[]; media: { images: string[]; videos: string[] }; priceKobo: number; compareAtKobo: number | null; stockCount: number; collectionId: string | null; isActive: boolean; createdAt: string };
type Shipping = { fullName?: string; phone?: string; line?: string; city?: string; state?: string };
type Order = { id: string; userId: string; status: string; totalKobo: number; shipping: Shipping | null; note: string | null; items?: LineItem[]; createdAt: string; updatedAt: string };
type Collection = { id: string; name: string; slug: string; description: string; imageUrl: string | null; sortOrder: number; isActive: boolean; createdAt: string };
type Message = { id: string; name: string; email: string; message: string; userId: string | null; status: string; createdAt: string };
type Me = { id: string; email: string; name?: string; role?: string };
type LineItem = { id: string; title: string; unitPriceKobo: number; quantity: number; media?: { images: string[] } };

const badgeColors: Record<string, string> = {
  HOT: 'bg-red-600 text-white',
  LIMITED: 'bg-amber-400 text-slate-950',
  CLASSIC: 'bg-[#0b1320] text-white',
  EXCLUSIVE: 'bg-[#b47d11] text-white',
  NEW: 'bg-[#e5b93b] text-[#0b1320]',
};

function statusColor(s: string) {
  if (s === 'delivered') return 'bg-emerald-50 text-emerald-700 border border-emerald-200';
  if (s === 'shipped') return 'bg-blue-50 text-blue-700 border border-blue-200';
  if (s === 'pending') return 'bg-amber-50 text-amber-700 border border-amber-200';
  if (s === 'cancelled' || s === 'refunded' || s === 'failed') return 'bg-red-50 text-red-600 border border-red-200';
  return 'bg-slate-50 text-slate-600 border border-slate-200';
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
              <button
                onClick={() => setTab('products')}
                className="rounded-full bg-[#e5b93b] px-4 py-1.5 text-sm font-bold text-[#0b1320] hover:bg-[#d4a72c]"
              >
                <Plus className="h-3.5 w-3.5 mr-1.5" /> Add Product
              </button>
            </div>
          </div>
          <nav className="grid grid-cols-6 gap-2 my-4">
            {TABS.map((t) => {
              const label = t === 'overview' ? 'Overview' : t === 'products' ? 'Products' : t === 'orders' ? 'Orders' : t === 'collections' ? 'Collections & Homepage' : t === 'messages' ? 'Messages' : 'Customers';
              const active = tab === t;
              return (
                <button
                  key={t}
                  onClick={() => setTab(t)}
                  className={`rounded-xl px-3 py-2 text-sm font-semibold transition-colors ${active ? 'bg-[#e5b93b] text-[#0b1320]' : 'bg-white/5 text-slate-300 hover:bg-white/10 border border-white/10'}`}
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
        {tab === 'collections' && <CollectionsTab />}
        {tab === 'messages' && <MessagesTab />}
        {tab === 'customers' && <CustomersTab />}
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
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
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
      setLoading(false);
    })();
  }, [onNotify]);

  if (loading) return <Spinner />;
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
                      <td className="p-2">{o.items?.length ?? 0}</td>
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
  const [collections, setCollections] = useState<Collection[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [stockFilter, setStockFilter] = useState<string>('all');
  const [modal, setModal] = useState<'add' | 'edit' | null>(null);
  const [editId, setEditId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    title: '', slug: '', brand: '', collectionId: '', description: '', tags: '', status: 'None', stock: '10',
    price: '', compareAt: '', images: [''], videos: [''],
  });

  useEffect(() => {
    (async () => {
      const [p, c] = await Promise.all([
        fetchJson<Product[]>(await api.admin.products.$get()),
        fetchJson<Collection[]>(await api.admin.collections.$get()),
      ]);
      setProducts(p ?? []);
      setCollections(c ?? []);
      setLoading(false);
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

  const pct = (actual: number, selling: number) => Math.round(((selling - actual) / actual) * 100);

  const openEdit = (p: Product) => {
    setEditId(p.id);
    setForm({
      title: p.title, slug: p.slug, brand: p.brand, collectionId: p.collectionId ?? '', description: p.description ?? '',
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
    }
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
    } catch { onNotify('Failed to save product'); } finally { setSaving(false); }
  };

  if (loading) return <Spinner />;

  return (
    <div className="space-y-5">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="relative flex-1 min-w-[240px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" aria-hidden="true" />
          <input placeholder="Search by product name, brand, or tag..." value={q} onChange={(e) => setQ(e.target.value)} className="pl-9 w-full rounded-xl border border-slate-200 bg-slate-50 p-2" />
        </div>
        <div className="flex gap-2">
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
          <button onClick={() => { setForm({ title: '', slug: '', brand: '', collectionId: '', description: '', tags: '', status: 'None', stock: '10', price: '', compareAt: '', images: [''], videos: [''] }); setEditId(null); setModal('add'); }} className="rounded-full bg-[#e5b93b] px-5 py-2 text-sm font-bold text-[#0b1320] hover:bg-[#d4a72c]">
            <Plus className="h-3.5 w-3.5 mr-1.5" /> Add New Product
          </button>
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b text-slate-500">
              <th className="p-3 text-left">Product</th>
              <th className="p-3 text-left">Collection &amp; Badge</th>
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
              const pc = actual && actual > 0 ? pct(actual, selling) : null;
              return (
                <tr key={p.id} className="border-b group">
                  <td className="p-3">
                    <div className="flex items-center gap-3">
                      <img src={(p.media?.images ?? [''])[0]} className="w-12 h-12 rounded-xl object-cover" alt="" />
                      <div>
                        <p className="font-bold text-[#0b1320]">{p.title}</p>
                        <p className="text-xs text-slate-500">{p.brand}</p>
                        {p.media?.videos?.length && <span className="mt-1 flex items-center gap-1 text-xs text-[#b47d11]"><Video className="h-3 w-3" /> Video attached</span>}
                      </div>
                    </div>
                  </td>
                  <td className="p-3">
                    <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold ${badgeColors[tag?.toUpperCase() ?? 'none'] || 'bg-slate-200 text-slate-600'}`}>{tag ?? '—'}</span>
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
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-bold text-[#0b1320] mb-1">Collection / Category</label>
                    <select value={form.collectionId} onChange={(e) => setForm({ ...form, collectionId: e.target.value })} className="w-full rounded-xl border border-slate-200 p-2">
                      <option value="">None</option>
                      {collections.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-[#0b1320] mb-1">Status Badge</label>
                    <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className="w-full rounded-xl border border-slate-200 p-2">
                      {BADGES.map((b) => <option key={b}>{b}</option>)}
                    </select>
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
                    {`${pct(Number(form.compareAt), Number(form.price)) < 0 ? '-' : '+'}${Math.abs(pct(Number(form.compareAt), Number(form.price)))}%`}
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
  const [tabFilter, setTabFilter] = useState<'all' | 'pending' | 'shipped' | 'delivered' | 'failed'>('all');
  const [q, setQ] = useState('');
  const [drawer, setDrawer] = useState<Order | null>(null);

  useEffect(() => {
    (async () => {
      const res = await api.admin.orders.$get();
      if (res.ok) { setOrders((await res.json()) as Order[]); setLoading(false); }
    })();
  }, []);

  const matchStatus = (o: Order) => {
    if (tabFilter === 'all') return true;
    if (tabFilter === 'pending') return o.status === 'pending';
    if (tabFilter === 'shipped') return o.status === 'shipped';
    if (tabFilter === 'delivered') return o.status === 'delivered';
    return o.status === 'cancelled' || o.status === 'refunded';
  };
  const filtered = orders.filter((o) => matchStatus(o) && (o.shipping?.fullName?.toLowerCase().includes(q.toLowerCase()) || o.id.slice(0, 8).includes(q.toUpperCase())));

  const setStatus = async (id: string, status: 'pending' | 'paid' | 'shipped' | 'delivered' | 'refunded' | 'cancelled') => {
    const res = await api.admin.orders[':id'].status.$patch({ param: { id }, json: { status } });
      if (res.ok) {
      const updated: Order = (await res.json()) as Order;
      setOrders(orders.map((o) => o.id === id ? updated : o));
      setDrawer(null);
    }
  };

  if (loading) return <Spinner />;

  const tabLabel = (t: string) => t === 'all' ? 'All' : t === 'pending' ? 'Pending' : t === 'shipped' ? 'In Delivery' : t === 'delivered' ? 'Delivered' : 'Failed';

  return (
    <div className="space-y-5">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="flex gap-2 overflow-x-auto">
          {(['all', 'pending', 'shipped', 'delivered', 'failed'] as const).map((t) => {
            const active = tabFilter === t;
            const count = filtered.filter((o) => matchStatus(o)).length;
            return (
              <button key={t} onClick={() => setTabFilter(t)} className={`px-3 py-1.5 rounded-full text-sm font-bold whitespace-nowrap ${active ? 'bg-[#e5b93b] text-[#0b1320]' : 'bg-slate-100 text-slate-600'}`}>
                {tabLabel(t)} ({count})
              </button>
            );
          })}
        </div>
        <div className="relative flex-1 min-w-[240px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" aria-hidden="true" />
          <input placeholder="Search by Order ID, Customer Name, Phone, or State" value={q} onChange={(e) => setQ(e.target.value)} className="pl-9 w-full rounded-xl border border-slate-200 bg-slate-50 p-2" />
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
                <td className="p-3 text-slate-600">{o.items?.length ?? 0} item(s)</td>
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
                <div>
                  <p className="font-bold text-[#0b1320] mb-2">Items</p>
                  <div className="space-y-2">
                    {(drawer.items ?? []).map((i) => (
                      <div key={i.id} className="flex items-center gap-3">
                        <img src={i.media?.images?.[0]} className="w-10 h-10 rounded-lg object-cover" alt="" />
                        <div className="flex-1">
                          <p className="font-bold text-sm">{i.title}</p>
                          <p className="text-xs text-slate-500">Qty {i.quantity}</p>
                        </div>
                        <p className="text-sm font-bold">{formatPrice(i.unitPriceKobo * i.quantity)}</p>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="bg-[#0b1320] text-white rounded-xl p-4">
                  <p className="font-bold">Total</p>
                  <p className="text-2xl font-extrabold">{formatPrice(drawer.totalKobo ?? 0)}</p>
                </div>
                <div>
                  <p className="font-bold text-[#0b1320] mb-2">Fulfillment</p>
                  <p className="text-sm text-slate-600 mb-3">Current status: <span className={`font-bold ${statusColor(drawer.status)}`}>{drawer.status}</span></p>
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

function CollectionsTab() {
  const [collections, setCollections] = useState<Collection[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    (async () => {
      const res = await api.admin.collections.$get();
      if (res.ok) { setCollections(await res.json()); setLoading(false); }
    })();
  }, []);
  if (loading) return <Spinner />;
  return (
    <div className="space-y-5">
      <h2 className="text-lg font-bold text-[#0b1320]">Homepage Collections</h2>
      <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-6">
        {collections.map((c) => (
          <div key={c.id} className="border border-slate-200 rounded-2xl p-4 flex flex-col">
            <div className="aspect-[4/3] bg-slate-50 rounded-xl mb-3 overflow-hidden relative">
              <img src={c.imageUrl ?? 'https://images.unsplash.com/photo-1483985988355-763728e1935b?w=600'} className="w-full h-full object-cover" alt="" />
            </div>
            <h3 className="font-bold text-[#0b1320]">{c.name}</h3>
            <p className="text-sm text-slate-600">{c.description ?? 'No tagline.'}</p>
            <div className="mt-auto flex items-center justify-between">
              <span className="text-xs text-slate-500">Sort: {c.sortOrder}</span>
              <button className="text-xs font-bold text-red-600 underline">Delete</button>
            </div>
          </div>
        ))}
        <div className="border-2 border-dashed border-slate-200 rounded-2xl p-4 flex flex-col items-center justify-center hover:bg-slate-50 cursor-pointer">
          <Plus className="h-5 w-5 text-[#b47d11]" /> <span className="text-sm font-bold text-[#b47d11]">Add Collection</span>
        </div>
      </div>
    </div>
  );
}

function MessagesTab() {
  const [msgs, setMsgs] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState<Message | null>(null);
  useEffect(() => {
    (async () => {
      const res = await api.admin.messages.$get();
      if (res.ok) { setMsgs(await res.json()); setLoading(false); }
    })();
  }, []);
  if (loading) return <Spinner />;
  return (
    <div className="flex flex-col lg:flex-row gap-6 h-[70vh]">
      <div className="lg:w-1/3 border-r border-slate-200 flex flex-col">
        <h2 className="p-5 text-lg font-bold text-[#0b1320] border-b border-slate-200">Inbox</h2>
        <div className="overflow-y-auto">
          {msgs.length === 0 ? <p className="p-5 text-center text-slate-500">No messages.</p> : (
            <div className="space-y-1">
              {msgs.map((m) => (
                <button
                  key={m.id}
                  onClick={() => setOpen(m)}
                  className={`w-full p-4 text-left border-b border-slate-100 hover:bg-slate-50 flex justify-between items-start ${m.status === 'new' ? 'border-l-4 border-[#e5b93b]' : ''}`}
                >
                  <div>
                    <p className="font-bold text-[#0b1320]">{m.name}</p>
                    <p className="text-xs text-slate-500">{m.email}</p>
                    <p className="text-sm text-slate-600 line-clamp-1 mt-1">{m.message}</p>
                  </div>
                  <span className={`text-xs font-bold rounded-full px-2 py-0.5 ${m.status === 'new' ? 'bg-amber-50 text-amber-700' : 'bg-slate-200 text-slate-600'}`}>{m.status === 'new' ? 'Unread' : 'Read'}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
      <div className="flex-1 bg-white border border-slate-200 rounded-2xl shadow-sm p-6">
        {open ? (
          <div>
            <h2 className="text-lg font-bold text-[#0b1320] mb-2">{open.name}</h2>
            <p className="text-sm text-slate-600 mb-4">{open.email}</p>
            <p className="text-slate-700 leading-relaxed mb-6">{open.message}</p>
            <div className="flex gap-3">
              <button className="text-sm font-bold text-[#b47d11] hover:text-[#0b1320] flex items-center gap-1">Copy Email <ArrowRight className="h-3 w-3" /></button>
              <button className="text-sm font-bold text-[#b47d11] hover:text-[#0b1320] flex items-center gap-1">Copy Phone <ArrowRight className="h-3 w-3" /></button>
              <button className="px-4 py-2 rounded-lg border border-slate-200 text-sm font-bold text-[#0b1320] hover:bg-slate-50">Mark {open.status === 'new' ? 'as Read' : 'as Unread'}</button>
              <button className="px-4 py-2 rounded-lg border border-red-200 text-sm font-bold text-red-600 hover:bg-red-50">Delete Message</button>
            </div>
          </div>
        ) : (
          <div className="flex h-full items-center justify-center text-slate-500">Select a message to read.</div>
        )}
      </div>
    </div>
  );
}

function CustomersTab() {
  const [users, setUsers] = useState<Me[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');
  useEffect(() => {
    (async () => {
      const res = await api.me.$get();
      if (res.ok) { setUsers([await res.json()]); setLoading(false); }
    })();
  }, []);
  if (loading) return <Spinner />;
  const filtered = users.filter((u) => u.name?.toLowerCase().includes(q.toLowerCase()) || u.email.toLowerCase().includes(q.toLowerCase()));
  return (
    <div className="space-y-5">
      <div className="flex gap-4">
        <div className="relative flex-1 min-w-[240px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" aria-hidden="true" />
          <input placeholder="Search customers by name or email..." value={q} onChange={(e) => setQ(e.target.value)} className="pl-9 w-full rounded-xl border border-slate-200 bg-slate-50 p-2" />
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b text-slate-500">
              <th className="p-3 text-left">Customer</th>
              <th className="p-3 text-left">Email</th>
              <th className="p-3 text-left">Role</th>
              <th className="p-3 text-left">Joined</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((u) => (
              <tr key={u.id} className="border-b">
                <td className="p-3 font-bold">{u.name ?? 'Customer'}</td>
                <td className="p-3">{u.email}</td>
                <td className="p-3"><span className={`rounded-full px-2 py-0.5 text-xs font-bold ${u.role === 'admin' ? 'bg-amber-50 text-amber-700 border border-amber-200' : 'bg-slate-100 text-slate-600 border border-slate-200'}`}>{u.role ?? 'customer'}</span></td>
                <td className="p-3 text-slate-600">—</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
