import { useNavigate } from '@tanstack/react-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  AlertTriangle,
  ChevronRight,
  Mail,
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
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, PieChart, Pie, Cell, BarChart, Bar } from 'recharts';

const BADGES = ['None', 'HOT', 'LIMITED', 'CLASSIC', 'EXCLUSIVE', 'NEW'];
type TabId = 'overview' | 'products' | 'orders' | 'messages' | 'members';
const TABS: TabId[] = ['overview', 'products', 'orders', 'messages', 'members'];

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
type Me = { id: string; email: string; name?: string; role?: string };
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
  return 'bg-slate-50 text-slate-500 border border-slate-200';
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
  const [mobileChatOpen, setMobileChatOpen] = useState(false);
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
              <p className="text-sm text-slate-500">{new Date().toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}</p>
            </div>
          </div>
          {!mobileChatOpen && (
            <nav className="flex items-center gap-2 overflow-x-auto pb-2 no-scrollbar">
              {TABS.map((t) => {
                const label = t === 'overview' ? 'Overview' : t === 'products' ? 'Products' : t === 'orders' ? 'Orders' : t === 'messages' ? 'Messages' : 'Members';
                const active = tab === t;
                return (
                  <button
                    key={t}
                    onClick={() => setTab(t)}
                    className={`shrink-0 whitespace-nowrap px-4 py-2 rounded-xl text-xs font-semibold transition-colors ${active ? 'bg-[#e5b93b] text-[#0b1320]' : 'bg-white/5 text-slate-500 hover:bg-white/10 border border-white/10'}`}
                  >
                    {label}
                  </button>
                );
              })}
            </nav>
          )}
        </div>
      </section>

      <div className={`max-w-7xl mx-auto px-6 py-10 ${mobileChatOpen ? 'p-0 min-h-[calc(100dvh-4rem)]' : ''}`}>
        {tab === 'overview' && <OverviewTab setTab={setTab} />}
        {tab === 'products' && <ProductsTab onNotify={notify} />}
        {tab === 'orders' && <OrdersTab />}
        {tab === 'messages' && <MessagesTab mobileChatOpen={mobileChatOpen} setMobileChatOpen={setMobileChatOpen} />}
        {tab === 'members' && <MembersTab me={me} />}
      </div>
    </div>
  );
}

async function fetchJson<T>(res: Response): Promise<T | null> {
  if (!res.ok) return null;
  return (await res.json()) as T;
}

function OverviewTab({ setTab }: { setTab: (t: TabId) => void }) {
  const [range, setRange] = useState<'7d' | '30d' | '12m' | 'all'>('30d');
  const [ov, setOv] = useState<{
    totalSalesKobo: number; paidOrderCount: number; pendingCount: number; inDeliveryCount: number;
    lowStockCount: number; outOfStockCount: number; unreadMessages: number;
    revenueOverTime: { label: string; revenue: number }[];
    statusBreakdown: { status: string; count: number }[];
    topProducts: { title: string; sold: number; revenue: number }[];
    recentOrders: Order[]; lowStockProducts: Product[];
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
    { label: 'Revenue', value: formatPrice(ov.totalSalesKobo), color: '#b47d11', sub: `${ov.paidOrderCount} paid orders` },
    { label: 'Paid Orders', value: String(ov.paidOrderCount), color: '#10b981', sub: 'completed payments' },
    { label: 'Pending / In Delivery', value: `${ov.pendingCount} / ${ov.inDeliveryCount}`, color: '#f59e0b', sub: 'needs attention' },
    { label: 'Low / Out of Stock', value: `${ov.lowStockCount} / ${ov.outOfStockCount}`, color: '#ef4444', sub: 'restock soon' },
    { label: 'Unread Messages', value: String(ov.unreadMessages), color: '#3b82f6', sub: 'customer inquiries' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h2 className="text-xl font-black text-[#0b1320]">Overview</h2>
        <select value={range} onChange={(e) => setRange(e.target.value as typeof range)} className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-bold">
          <option value="7d">Last 7 days</option>
          <option value="30d">Last 30 days</option>
          <option value="12m">Last 12 months</option>
          <option value="all">All time</option>
        </select>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        {kpis.map((k) => (
          <div key={k.label} className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
            <p className="text-xs font-bold mb-1" style={{ color: k.color }}>{k.label}</p>
            <p className="text-xl font-extrabold text-[#0b1320]">{k.value}</p>
            <p className="mt-1 text-[10px] text-slate-500">{k.sub}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
          <h3 className="text-sm font-bold text-[#0b1320] mb-4">Revenue Over Time</h3>
          {ov.revenueOverTime.length === 0 ? (
            <div className="h-[240px] flex items-center justify-center text-slate-400 text-sm">No revenue data</div>
          ) : (
            <ResponsiveContainer width="100%" height={240}>
              <LineChart data={ov.revenueOverTime}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="label" tick={{ fontSize: 10 }} />
                <YAxis tickFormatter={(v) => formatPrice(v)} tick={{ fontSize: 10 }} width={70} />
                <Tooltip formatter={(v) => formatPrice(Number(v))} />
                <Line type="monotone" dataKey="revenue" stroke="#b47d11" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
          <h3 className="text-sm font-bold text-[#0b1320] mb-4">Order Status Breakdown</h3>
          {ov.statusBreakdown.length === 0 ? (
            <div className="h-[240px] flex items-center justify-center text-slate-400 text-sm">No order data</div>
          ) : (
            <ResponsiveContainer width="100%" height={240}>
              <PieChart>
                <Pie data={ov.statusBreakdown} dataKey="count" nameKey="status" cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={2}>
                  {ov.statusBreakdown.map((s, i) => <Cell key={i} fill={STATUS_COLORS[s.status] ?? '#cbd5e1'} />)}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
        <h3 className="text-sm font-bold text-[#0b1320] mb-4">Top 5 Selling Products (Paid Orders)</h3>
        {ov.topProducts.length === 0 ? (
          <div className="h-[240px] flex items-center justify-center text-slate-400 text-sm">No product data</div>
        ) : (
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={ov.topProducts}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="title" tick={{ fontSize: 10 }} />
              <YAxis tick={{ fontSize: 10 }} />
              <Tooltip formatter={(v, n) => n === 'revenue' ? formatPrice(Number(v)) : Number(v)} />
              <Bar dataKey="sold" fill="#b47d11" />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-[#0b1320]">Recent Orders</h3>
            <button onClick={() => setTab('orders')} className="text-xs font-bold text-[#b47d11] hover:underline">View all</button>
          </div>
          {ov.recentOrders.length === 0 ? (
            <p className="text-sm text-slate-400">No recent orders</p>
          ) : (
            <ul className="space-y-2">
              {ov.recentOrders.slice(0, 5).map((o) => (
                <li key={o.id} className="flex items-center justify-between text-sm">
                  <span className="font-bold text-[#0b1320]">#{o.id.slice(0, 8)}</span>
                  <span className="text-slate-500">{formatPrice(o.totalKobo)}</span>
                  <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${statusColor(o.status)}`}>{o.status}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-[#0b1320]">Low Stock Products</h3>
            <button onClick={() => setTab('products')} className="text-xs font-bold text-[#b47d11] hover:underline">View all</button>
          </div>
          {ov.lowStockProducts.length === 0 ? (
            <p className="text-sm text-slate-400">All products stocked</p>
          ) : (
            <ul className="space-y-2">
              {ov.lowStockProducts.slice(0, 5).map((p) => (
                <li key={p.id} className="flex items-center justify-between text-sm">
                  <span className="font-bold text-[#0b1320] truncate max-w-[60%]">{p.title}</span>
                  <span className={`text-xs font-bold ${p.stockCount <= 0 ? 'text-red-600' : 'text-amber-600'}`}>{p.stockCount <= 0 ? 'Out of stock' : `Low: ${p.stockCount}`}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
    <p className="mt-4 text-center text-xs text-slate-400">Build: {new Date().toLocaleString()}</p>
  );
}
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
        const p = await fetchJson<{ products: Product[]; total: number }>(await api.admin.products.$get());
        setProducts(p?.products ?? []);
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
      if (res.ok) { const json = (await res.json()) as unknown as Product[] | { products: Product[] }; setProducts(Array.isArray(json) ? json : json.products ?? []); onNotify('Product saved'); }
      setLoading(false);
    } catch { setError('Failed to save product.'); } finally { setSaving(false); }
  };

  if (loading) return <Spinner />;
  if (error) return <div className="py-16 text-center">{error}</div>;

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" aria-hidden="true" />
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
                    {tag ? <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold ${badgeColors[tag.toUpperCase()] || 'bg-[#2A3548] text-slate-500'}`}>{tag}</span> : <span className="text-xs text-slate-500">—</span>}
                  </td>
                  <td className="p-3">
                    <p className="font-bold text-[#0b1320]">{formatPrice(selling)}</p>
                    {actual && actual > selling && <p className="text-xs line-through text-slate-500">{formatPrice(actual)}</p>}
                    {pc !== null && <span className={`text-[10px] font-bold ${pc < 0 ? 'text-red-600' : 'text-emerald-600'}`}>{pc < 0 ? `-${Math.abs(pc)}%` : `+${pc}%`}</span>}
                  </td>
                  <td className="p-3">
                    <span className={`px-2 py-0.5 rounded text-xs font-bold ${p.stockCount <= 0 ? 'bg-red-50 text-red-600' : p.stockCount <= 5 ? 'bg-amber-50 text-amber-700' : 'bg-emerald-50 text-emerald-600'}`}>
                      {p.stockCount <= 0 ? 'Out of Stock' : p.stockCount <= 5 ? `Low: ${p.stockCount}` : `In Stock: ${p.stockCount}`}
                    </span>
                  </td>
                  <td className="p-3">
                    <div className="flex items-center gap-2">
                      <button onClick={() => openEdit(p)} className="p-1.5 rounded-lg text-slate-500 hover:bg-white" title="Edit"><User className="h-4 w-4" /></button>
                      <button
                        onClick={() => {
                          (async () => {
                            const r = await api.admin.products[':id'].$patch({ param: { id: p.id }, json: { stockCount: p.stockCount <= 0 ? 10 : 0 } });
                            if (r.ok) { const updated: Product = await r.json(); setProducts(products.map(x => x.id === p.id ? updated : x)); onNotify('Stock toggled'); }
                          })();
                        }}
                        className="p-1.5 rounded-lg text-slate-500 hover:bg-white" title="Toggle Stock"
                      >
                        {p.stockCount <= 0 ? <ShoppingCart className="h-4 w-4 text-slate-500" /> : <Star className="h-4 w-4 text-[#b47d11]" />}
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
              <button onClick={() => setModal(null)} className="p-1 hover:bg-white rounded-full"><X className="h-5 w-5" /></button>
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
                    <button type="button" disabled={!form.videos[0]} onClick={() => setForm({ ...form, videos: [] })} className="px-3 py-2 rounded-lg bg-white text-red-600 text-sm font-bold disabled:opacity-50">Remove</button>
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

  const setStatus = async (id: string, status: 'pending' | 'paid' | 'shipped' | 'delivered') => {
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
              <button key={t} onClick={() => setTabFilter(t)} className={`shrink-0 whitespace-nowrap px-3 py-1.5 rounded-full text-sm font-bold ${active ? 'bg-[#e5b93b] text-[#0b1320]' : 'bg-white text-slate-500'}`}>
                {tabLabel(t)} ({count})
              </button>
            );
          })}
        </div>
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" aria-hidden="true" />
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
                <td className="p-3 text-slate-500">{new Date(o.createdAt).toLocaleString()}</td>
                <td className="p-3">{o.shipping?.fullName ?? 'Customer'}</td>
                <td className="p-3 text-slate-500">{o.shipping?.city ?? '—'}, {o.shipping?.state ?? '—'}</td>
                <td className="p-3 text-slate-500">{o.itemCount ?? 0} item(s)</td>
                <td className="p-3 font-bold">{formatPrice(o.totalKobo ?? 0)}</td>
                <td className="p-3"><span className={`rounded-full px-2 py-0.5 text-xs font-bold ${statusColor(o.status)}`}>{o.status}</span></td>
                <td className="p-3"><ChevronRight className="h-4 w-4 text-slate-500" /></td>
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
              <button onClick={() => setDrawer(null)} className="p-1 hover:bg-white rounded-full"><X className="h-5 w-5" /></button>
            </div>
            <div className="p-6 overflow-y-auto">
              <div className="space-y-5">
                <div>
                  <p className="font-bold text-[#0b1320]">Customer</p>
                  <p className="text-sm text-slate-500">{drawer.shipping?.fullName}</p>
                  <p className="text-sm text-slate-500">{drawer.shipping?.phone}</p>
                </div>
                <div className="bg-slate-50 rounded-xl p-4">
                  <p className="font-bold text-[#0b1320] mb-2">Delivery Address</p>
                  <p className="text-sm">{drawer.shipping?.line}</p>
                  <p className="text-sm">{drawer.shipping?.city}, {drawer.shipping?.state}</p>
                  <p className="text-sm text-slate-500">Note: {drawer.note ?? 'None'}</p>
                </div>
                <div className="bg-[#0b1320] text-white rounded-xl p-4">
                  <p className="font-bold">Total</p>
                  <p className="text-2xl font-extrabold">{formatPrice(drawer.totalKobo ?? 0)}</p>
                </div>
                <div>
                  <p className="font-bold text-[#0b1320] mb-2">Fulfillment</p>
                  <p className="text-sm text-slate-500 mb-3">Current status: <span className={`font-bold ${statusColor(drawer.status)}`}>{drawer.status}</span></p>
                  {drawer.status === 'paid' && (
                    <button onClick={() => setStatus(drawer.id, 'shipped')} className="rounded-lg bg-[#e5b93b] px-4 py-2 font-bold text-[#0b1320] hover:bg-[#d4a72c] mr-2">Dispatch (Mark In Delivery)</button>
                  )}
                  {drawer.status === 'pending' && (
                    <>
<button onClick={() => setStatus(drawer.id, 'shipped')} className="rounded-lg bg-[#e5b93b] px-4 py-2 font-bold text-[#0b1320] hover:bg-[#d4a72c] mr-2">Dispatch Order (Mark In Delivery)</button>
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

function MessagesTab({ mobileChatOpen = false, setMobileChatOpen }: { mobileChatOpen?: boolean; setMobileChatOpen?: (v: boolean) => void }) {
  const [msgs, setMsgs] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [reply, setReply] = useState('');
  const [sending, setSending] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [replyError, setReplyError] = useState<string | null>(null);
  const pollingInterval = useRef<number | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const open = msgs.find((m) => m.id === openId) ?? null;

  useEffect(() => {
    if (setMobileChatOpen && typeof window !== 'undefined') {
      setMobileChatOpen(openId !== null && window.innerWidth < 768);
    }
  }, [openId, setMobileChatOpen]);

  useEffect(() => {
    if (open && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [open]);

  const isMobileChat = mobileChatOpen && typeof window !== 'undefined' && window.innerWidth < 768;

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
    setReplyError(null);
    try {
      const res = await api.admin.messages[':id'].reply.$patch({ param: { id: open.id }, json: { adminReply: reply.trim() } });
      if (!res.ok) {
        const err = (await res.json().catch(() => ({})) as { error?: string; code?: string });
        setReplyError(`Failed to send reply (${res.status}): ${err.error ?? 'Unknown error'}${err.code ? ` [${err.code}]` : ''}`);
        return;
      }
      const fresh = await load();
      if (fresh) setOpenId(fresh.find((m) => m.id === open.id) ? open.id : null);
      setReply('');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to send reply.';
      setReplyError(message);
    } finally {
      setSending(false);
    }
  };

  const markRead = async (id: string) => {
    setMsgs((prev) => prev.map((m) => (m.id === id ? { ...m, replies: m.replies.map((r) => ({ ...r, isRead: true })), unreadCount: 0 } : m)));
    try {
      await api.admin.messages[':id'].read.$post({ param: { id } });
    } catch {
      // ignore
    }
  };

  const openThread = (id: string) => {
    setOpenId(id);
    setReplyError(null);
    void markRead(id);
  };

  const deleteThread = async (id: string) => {
    if (!window.confirm('Delete this conversation thread?')) return;
    setDeleting(id);
    try {
      await api.admin.messages[':id'].$delete({ param: { id } });
      setOpenId(null);
      setMsgs((prev) => prev.filter((m) => m.id !== id));
      await load();
    } catch {
      setError('Failed to delete conversation.');
    } finally {
      setDeleting(null);
    }
  };

  if (loading) return <Spinner />;
  if (error) return <div className="py-16 text-center">{error}</div>;

  const showListOnMobile = openId === null;
  const showContentOnMobile = openId !== null;

  const allMessages = (m: Message) => [
    { id: `root-${m.id}`, senderRole: 'user' as const, body: m.message, createdAt: m.createdAt },
    ...m.replies,
  ].sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());

  const unreadCount = (m: Message) => m.replies.filter((r) => r.senderRole === 'user' && !r.isRead).length;

  const viewerRole = 'admin' as const;

  return (
    <div className={`w-full bg-white ${isMobileChat ? 'h-[calc(100dvh-4rem)] p-0' : 'py-8'}`}>
      <div className={`flex flex-col md:flex-row gap-4 md:gap-6 ${isMobileChat ? 'h-full min-h-0' : 'h-[480px]'}`}>
        <div className={`${showListOnMobile ? 'flex' : 'hidden'} md:flex md:w-1/3 flex-col min-h-0 bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden ${isMobileChat ? 'hidden' : ''}`}>
          <div className="p-4 border-b border-slate-200 flex items-center justify-between shrink-0">
            <h2 className="font-bold text-[#0b1320]">Inbox</h2>
          </div>
          <div className="overflow-y-auto flex-1 min-h-0">
            {msgs.length === 0 ? (
              <div className="p-6 text-center">
                <p className="text-sm text-slate-500">No messages.</p>
              </div>
            ) : (
              msgs.map((m) => {
                const allMessages = [
                  { body: m.message, createdAt: m.createdAt },
                  ...m.replies.map((r) => ({ body: r.body, createdAt: r.createdAt })),
                ].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
                const latestMsg = allMessages[0];
                const snippet = latestMsg?.body ?? m.message;
                const snippetDate = latestMsg?.createdAt ?? m.createdAt;
                const isProduct = !!m.productTitle;
                const hasUnread = unreadCount(m) > 0;
                return (
                  <div key={m.id} className={`w-full p-4 text-left bg-white hover:bg-slate-50 flex justify-between items-start gap-3 transition-colors ${openId === m.id ? 'bg-amber-50/60' : ''}`}>
                    <div className="flex-1 min-w-0 cursor-pointer group" onClick={() => openThread(m.id)}>
                      <div className="flex items-start gap-2 mb-1">
                        {isProduct && m.productImage ? (
                          <img
                            src={m.productImage}
                            alt=""
                            className="w-9 h-9 rounded-lg object-cover shrink-0"
                            onError={(e) => { (e.target as HTMLImageElement).src = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="400" height="300" viewBox="0 0 400 300"%3E%3Crect fill="%23e2e8f0" width="400" height="300"/%3E%3Ctext x="50%" y="50%" font-family="sans-serif" font-size="16" fill="%2394a3b8" dominant-baseline="middle" text-anchor="middle"%3EImage unavailable%3C/text%3E%3C/svg%3E'; }}
                          />
                        ) : (
                          <div className="w-9 h-9 rounded-lg bg-white shrink-0 flex items-center justify-center">
                            <Mail className="h-4 w-4 text-slate-500" />
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="font-bold text-[#0b1320] text-sm truncate">
                            {isProduct ? `Re: ${m.productTitle}` : m.name}
                          </p>
                          {isProduct ? (
                            <p className="text-[10px] font-bold text-[#b47d11] truncate">Customer</p>
                          ) : (
                            <p className="text-[10px] font-bold text-[#b47d11] truncate">HBstudio Support</p>
                          )}
                          <p className="text-xs text-slate-500 line-clamp-2 mt-1">{snippet}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 mt-2 pl-11">
                        <span className="text-[10px] text-slate-500">{new Date(snippetDate).toLocaleDateString()}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {m.status === 'closed' && (
                        <span className="bg-white text-slate-500 text-[10px] font-bold uppercase px-2 py-0.5 rounded-full">Closed</span>
                      )}
                      {m.status !== 'closed' && hasUnread && (
                        <span className="w-6 h-6 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center">
                          {unreadCount(m)}
                        </span>
                      )}
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          void deleteThread(m.id);
                        }}
                        disabled={deleting === m.id}
                        className="p-1.5 text-slate-500 hover:text-rose-600 transition-colors"
                        aria-label="Delete conversation"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        <div className={`${showContentOnMobile ? 'flex' : 'hidden'} md:flex md:flex-1 flex-col min-h-0 bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden ${isMobileChat ? 'w-full h-full min-h-0 border-0 p-0 shadow-none rounded-none bg-transparent' : ''}`}>
          {open ? (
            <div className={`flex flex-col h-full min-h-0 ${isMobileChat ? 'h-full bg-transparent' : ''}`}>
              <div className={`px-4 py-3 border-b border-slate-200 flex items-center justify-between shrink-0 ${isMobileChat ? 'px-2 py-2 border-0 bg-transparent' : ''}`}>
                <div className="flex items-center gap-2.5">
                  <button onClick={() => setOpenId(null)} className="p-2 rounded-lg hover:bg-white text-slate-500 hover:text-[#0b1320] transition-colors" title="Back to Inbox" aria-label="Back to Inbox">
                    <ArrowLeft className="h-4 w-4" />
                  </button>
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-[#0b1320] text-sm truncate">{open.name}</p>
                    <p className="text-xs text-slate-500 truncate">{open.email}</p>
                  </div>
                </div>
                <button onClick={() => void deleteThread(open.id)} disabled={deleting === open.id} className="p-1.5 text-slate-500 hover:text-rose-600 transition-colors" aria-label="Delete conversation">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              {open.productTitle && (() => {
                const slug = open.productSlug || open.message.match(/\(([a-z0-9-]+)\)/i)?.[1] || open.productTitle.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
                return (
                  <div className="px-4 py-3 border-b border-slate-200 shrink-0">
                    <p className="text-[10px] font-bold text-[#b47d11] mb-1">Product Inquiry</p>
                    <a href={`/products/${slug}`} className="flex items-center gap-3 rounded-xl border border-slate-200 p-2 hover:border-[#e5b93b] transition-colors cursor-pointer">
                      {open.productImage ? (
                        <img src={open.productImage} alt="" className="w-10 h-10 rounded-lg object-cover" onError={(e) => { (e.target as HTMLImageElement).src = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="400" height="300" viewBox="0 0 400 300"%3E%3Crect fill="%23e2e8f0" width="400" height="300"/%3E%3Ctext x="50%" y="50%" font-family="sans-serif" font-size="16" fill="%2394a3b8" dominant-baseline="middle" text-anchor="middle"%3EImage unavailable%3C/text%3E%3C/svg%3E'; }} />
                      ) : (
                        <div className="w-10 h-10 rounded-lg bg-white flex items-center justify-center">
                          <span className="text-slate-500 text-xs">P</span>
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-bold text-[#b47d11] truncate">{open.productTitle}</p>
                        {open.productPrice && <p className="text-xs text-slate-500">{formatPrice(Number(open.productPrice))}</p>}
                      </div>
                      <span className="ml-auto text-xs font-bold text-[#b47d11]">View Product →</span>
                    </a>
                  </div>
                );
              })()}
              <div className={`flex-1 overflow-y-auto p-4 space-y-4 ${isMobileChat ? 'p-2' : ''}`} ref={scrollRef}>
                {allMessages(open).map((r) => {
                  const isViewer = r.senderRole === viewerRole;
                  return (
                    <div key={r.id} className={`flex flex-col gap-1 ${isViewer ? 'items-end' : 'items-start'}`}>
                      <p className="text-[10px] font-bold text-slate-500 uppercase">
                        {isViewer ? 'YOU (HBSTUDIO)' : 'CUSTOMER'} · {new Date(r.createdAt).toLocaleString()}
                      </p>
                      <div className={`max-w-[85%] ${isViewer ? 'self-end' : 'self-start'}`}>
                        <div className={`rounded-2xl p-3 text-sm leading-relaxed ${isViewer ? 'bg-[#e5b93b] text-[#0b1320] rounded-tl-none' : 'bg-white text-[#0b1320] rounded-tr-none'}`}>
                          {r.body}
                        </div>
                      </div>
                    </div>
                  );
                })}
                {open.replies.length === 0 && (
                  <p className="text-sm text-slate-500">No replies yet.</p>
                )}
              </div>
              <div className={`border-t border-slate-200 p-4 bg-white shrink-0 ${isMobileChat ? 'border-t-0 p-2 bg-transparent' : ''}`}>
                {open.status === 'closed' ? (
                  <div className="bg-slate-50 border-t border-slate-200 p-4 text-center text-xs text-slate-500">
                    This conversation has been closed. Need help with something else? Reach out via our Contact form or inquire on any product.
                  </div>
                ) : (
                  <>
                    <form onSubmit={(e) => { e.preventDefault(); sendReply(); }} className={`flex flex-col sm:flex-row gap-2 ${isMobileChat ? 'flex-row items-end gap-2' : ''}`}>
                      <textarea value={reply} onChange={(e) => setReply(e.target.value)} placeholder="Type your reply…" rows={isMobileChat ? 1 : 2} className={`flex-1 resize-none rounded-xl border border-slate-200 bg-white p-3 text-sm text-[#0b1320] placeholder-slate-400 focus:border-[#e5b93b] focus:outline-none focus:ring-0 ${isMobileChat ? 'text-xs p-2 min-h-0' : ''}`} />
                      <button type="submit" disabled={sending || !reply.trim()} className={`inline-flex items-center justify-center gap-2 rounded-full bg-[#e5b93b] px-5 py-2.5 text-sm font-bold text-[#0b1320] hover:bg-[#d4a72c] disabled:opacity-50 min-h-[44px] ${isMobileChat ? 'px-3 py-1.5 rounded-full text-xs min-h-0 h-8 shrink-0' : ''}`}>
                        {isMobileChat ? (sending ? '…' : 'Send') : (sending ? 'Sending…' : 'Send Reply')}
                      </button>
                    </form>
                    {replyError && (
                      <p className="mt-2 text-xs text-red-600 font-medium">{replyError}</p>
                    )}
                  </>
                )}
              </div>
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-8">
              {msgs.length === 0 ? (
                <>
                  <Mail className="h-12 w-12 mb-3 opacity-30 text-slate-500" />
                  <p className="font-bold text-[#0b1320] text-sm">No messages yet.</p>
                  <p className="mt-1 text-xs text-slate-500">Inquire on any product or use our Contact form to start a chat.</p>
                </>
              ) : (
                <>
                  <Mail className="h-12 w-12 mb-3 opacity-30 text-slate-500" />
                  <p className="font-bold text-[#0b1320] text-sm">Select a conversation</p>
                  <p className="mt-1 text-xs text-slate-500">Click a conversation on the left to view messages and reply.</p>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function MembersTab({ me }: { me: Me }) {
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

  const suspendedUntilLabel = (u: Member) => {
    if (!u.suspendedUntil) return 'Suspended (indefinite)';
    return `Suspended until ${new Date(u.suspendedUntil).toLocaleString()}`;
  };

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
        setActionError(String(err.error ?? `Role update failed (${res.status})`));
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
        notify(u.status === 'suspended' ? 'Suspension lifted' : 'Member suspended');
      } else {
        const err = (await res.json().catch(() => ({})) as { error?: string });
        setActionError(String(err.error ?? `Suspend failed (${res.status})`));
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
      } else { setError('Failed to send message.'); }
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
        setActionError(String(err.error ?? `Delete failed (${res.status})`));
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Delete failed';
      setActionError(message);
    } finally { setSavingFlag('delete', id, false); }
  };

  const actionButtons = (u: Member) => {
    if (isSelf(u)) {
      return <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wide">You</span>;
    }
    const btn = (label: string, onClick: () => void, disabled: boolean, color: string) => (
      <button
        onClick={onClick}
        disabled={disabled}
        className={`px-2.5 py-1.5 text-[11px] font-semibold rounded-lg whitespace-nowrap border md:py-1 md:text-xs ${color}`}
      >
        {label}
      </button>
    );
    return (
      <div className="flex items-center gap-1.5 whitespace-nowrap">
        {btn('Message', () => openMessage(u), saving.message[u.id], 'border border-slate-200 bg-white text-[#0b1320] hover:bg-slate-50 transition-colors')}
        {u.status === 'suspended' ? (
          btn('Unsuspend', () => toggleSuspend(u), saving.suspend[u.id], 'border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 transition-colors')
        ) : (
          btn('Suspend', () => openSuspend(u), saving.suspend[u.id], 'border border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100 transition-colors')
        )}
        {btn(u.role === 'admin' ? 'Revoke' : 'Make Admin', () => toggleRole(u), saving.role[u.id], u.role === 'admin' ? 'border border-red-200 bg-red-50 text-red-600 hover:bg-red-100' : 'bg-[#e5b93b] text-[#0b1320] hover:bg-[#d4a72c]')}
        <button
          onClick={() => requestDelete(u)}
          disabled={saving.delete[u.id]}
          className="px-2.5 py-1.5 text-[11px] font-semibold rounded-lg whitespace-nowrap md:py-1 md:text-xs text-slate-500 hover:text-red-600 hover:bg-red-50 transition-colors"
          title="Delete Account"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>
    );
  };

  const toggleSuspend = (u: Member) => {
    if (u.status === 'suspended') {
      setSavingFlag('suspend', u.id, true);
      api.admin.members[':id'].suspend.$patch({ param: { id: u.id }, json: { suspendedUntil: null, suspensionReason: null } })
        .then(async (res) => {
          if (res.ok) { await loadUsers(); notify('Suspension lifted'); }
          else {
            const err = (await res.json().catch(() => ({})) as { error?: string });
            setActionError(String(err.error ?? `Unsuspend failed (${res.status})`));
          }
        })
        .catch((err) => setActionError(err instanceof Error ? err.message : 'Unsuspend failed'))
        .finally(() => setSavingFlag('suspend', u.id, false));
    } else {
      openSuspend(u);
    }
  };

  if (loading) return <Spinner />;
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
    if (u.status !== 'suspended') return null;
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
      <td className="p-3">{actionButtons(u)}</td>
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
      <div className="grid grid-cols-2 gap-2">{actionButtons(u)}</div>
    </div>
  );

  return (
    <div className="space-y-5">
      {actionAlert}
      <div className="flex gap-4">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" aria-hidden="true" />
          <input placeholder="Search members by name or email..." value={q} onChange={(e) => setQ(e.target.value)} className="pl-9 w-full rounded-xl border border-slate-200 bg-slate-50 p-2 sm:p-3" />
        </div>
        <span className="self-baseline text-xs font-bold text-slate-500">{filtered.length} member(s)</span>
      </div>

      {/* Desktop table */}
      <div className="md:block hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-slate-500">
                <th className="p-3 text-left">Member</th>
                <th className="p-3 text-left">Email</th>
                <th className="p-3 text-left">Role</th>
                <th className="p-3 text-left">Joined</th>
                <th className="p-3 text-left">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(memberRow)}
            </tbody>
          </table>
        </div>
        {filtered.length === 0 && <p className="py-8 text-center text-slate-500">No members found.</p>}
      </div>

      {/* Mobile cards */}
      <div className="md:hidden space-y-3">
        {filtered.map(memberCard)}
        {filtered.length === 0 && <p className="py-8 text-center text-slate-500">No members found.</p>}
      </div>

      {/* Suspend modal */}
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

      {/* Message modal */}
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

      {/* Delete confirmation */}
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
