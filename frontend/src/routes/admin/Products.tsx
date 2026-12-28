import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api } from '../../lib/api';
import { formatPrice } from '../../lib/format';
import { Spinner } from '../../components/ui/Spinner';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Search, Edit2, Trash2, Copy, X, Plus, Image as ImageIcon, AlertCircle, RefreshCw } from 'lucide-react';

type Product = {
  id: string;
  title: string;
  brand: string;
  slug: string;
  priceKobo: number;
  stockCount: number;
  collectionId: string | null;
  isActive: boolean;
  media: { images: string[]; videos: string[] };
  tags: string[];
  description: string;
};

type Collection = { id: string; slug: string; name: string };

const naira = (kobo: number) => formatPrice(kobo);

export function AdminProducts() {
  const [products, setProducts] = useState<Product[]>([]);
  const [collections, setCollections] = useState<Collection[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerMode, setDrawerMode] = useState<'create' | 'edit'>('create');
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [saving, setSaving] = useState(false);

  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [search, setSearch] = useState('');
  const [collectionFilter, setCollectionFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  const [form, setForm] = useState({
    title: '',
    brand: '',
    price: '',
    stock: '',
    collectionId: '',
    description: '',
    tags: [] as string[],
    imageUrl: '',
    isActive: true,
  });

  const imageUrlRef = useRef<HTMLInputElement | null>(null);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const [pRes, cRes] = await Promise.all([
        api.admin.products.$get(),
        api.admin.collections.$get(),
      ]);
      if (!pRes.ok) throw new Error('Unable to load products');
      if (!cRes.ok) throw new Error('Unable to load collections');
      setProducts(await pRes.json());
      setCollections(await cRes.json());
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to load');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void load(); }, []);

  const collectionOptions = useMemo(
    () => collections.map((c) => ({ value: c.id, label: c.name })),
    [collections]
  );

  const filtered = useMemo(() => {
    return products.filter((p) => {
      const q = search.toLowerCase().trim();
      if (q && !p.title.toLowerCase().includes(q) && !p.brand.toLowerCase().includes(q)) return false;
      if (collectionFilter !== 'all' && p.collectionId !== collectionFilter) return false;
      if (statusFilter !== 'all') {
        if (statusFilter === 'active' && !p.isActive) return false;
        if (statusFilter === 'inactive' && p.isActive) return false;
      }
      return true;
    });
  }, [products, search, collectionFilter, statusFilter]);

  const total = products.length;
  const activeCount = products.filter((p) => p.isActive).length;
  const lowStock = products.filter((p) => p.stockCount > 0 && p.stockCount <= 5).length;
  const outOfStock = products.filter((p) => p.stockCount === 0).length;

  const openCreate = useCallback(() => {
    setDrawerMode('create');
    setEditingProduct(null);
    setForm({ title: '', brand: '', price: '', stock: '', collectionId: '', description: '', tags: [], imageUrl: '', isActive: true });
    setDrawerOpen(true);
  }, []);

  const openEdit = useCallback((product: Product) => {
    setDrawerMode('edit');
    setEditingProduct(product);
    setForm({
      title: product.title,
      brand: product.brand,
      price: (product.priceKobo / 100).toString(),
      stock: product.stockCount.toString(),
      collectionId: product.collectionId ?? '',
      description: product.description,
      tags: [...product.tags],
      imageUrl: product.media.images[0] ?? '',
      isActive: product.isActive,
    });
    setDrawerOpen(true);
  }, []);

  const closeDrawer = useCallback(() => {
    setDrawerOpen(false);
    setEditingProduct(null);
  }, []);

  const addTag = (raw: string) => {
    const t = raw.trim();
    if (!t || form.tags.includes(t)) return;
    setForm((prev) => ({ ...prev, tags: [...prev.tags, t] }));
  };

  const removeTag = (tag: string) => {
    setForm((prev) => ({ ...prev, tags: prev.tags.filter((t) => t !== tag) }));
  };

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const priceKobo = Math.round(Number(form.price || 0) * 100);
      const media = form.imageUrl ? { images: [form.imageUrl], videos: [] } : { images: [], videos: [] };
      const payload = {
        title: form.title,
        brand: form.brand || '',
        priceKobo,
        stockCount: Number(form.stock) || 0,
        collectionId: form.collectionId || null,
        description: form.description || '',
        tags: form.tags,
        media,
        isActive: form.isActive,
      };

      if (drawerMode === 'create') {
        const res = await api.admin.products.$post({ json: payload });
        if (!res.ok) throw new Error('Failed to create product');
      } else {
        const res = await api.admin.products[':id'].$patch({
          param: { id: editingProduct!.id },
          json: payload,
        });
        if (!res.ok) throw new Error('Failed to update product');
      }

      closeDrawer();
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to save product');
    } finally {
      setSaving(false);
    }
  }

  async function toggleStatus(id: string, current: boolean) {
    const res = await api.admin.products[':id'].$patch({
      param: { id },
      json: { isActive: !current },
    });
    if (!res.ok) { setError('Failed to update status'); return; }
    await load();
  }

  async function remove(id: string) {
    setDeleteId(null);
    setDeleting(true);
    try {
      const res = await api.admin.products[':id'].$delete({ param: { id } });
      if (!res.ok) throw new Error('Failed to delete');
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to delete product');
    } finally {
      setDeleting(false);
    }
  }

  async function duplicate(id: string) {
    const product = products.find((p) => p.id === id);
    if (!product) return;
    setEditingProduct(null);
    setForm({
      title: `Copy of ${product.title}`,
      brand: product.brand,
      price: (product.priceKobo / 100).toString(),
      stock: product.stockCount.toString(),
      collectionId: product.collectionId ?? '',
      description: product.description,
      tags: [...product.tags],
      imageUrl: product.media.images[0] ?? '',
      isActive: false,
    });
    setDrawerMode('create');
    setDrawerOpen(true);
  }

  return (
    <div className="space-y-6 p-8 sm:p-10">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-[#0b1320]">Products</h1>
          <p className="text-sm text-slate-500">Manage your catalog inventory and pricing.</p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4 mr-2" /> + Add Product
        </Button>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="p-4">
          <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Total Products</p>
          <p className="text-2xl font-black text-[#0b1320]">{total}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Active</p>
          <p className="text-2xl font-black text-emerald-600">{activeCount}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Low Stock (≤5)</p>
          <p className="text-2xl font-black text-amber-600">{lowStock}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Out of Stock</p>
          <p className="text-2xl font-black text-rose-600">{outOfStock}</p>
        </Card>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="grid gap-3 sm:grid-cols-3 items-start sm:items-center">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by title or brand…"
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-sm focus:border-[#e5b93b] focus:outline-none"
            />
          </div>
          <div className="relative flex-1">
            <AlertCircle className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <select
              value={collectionFilter}
              onChange={(e) => setCollectionFilter(e.target.value)}
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-sm bg-white focus:border-[#e5b93b] focus:outline-none"
            >
              <option value="all">All Collections</option>
              {collectionOptions.map((c) => (
                <option key={c.value} value={c.value}>{c.label}</option>
              ))}
            </select>
          </div>
          <div className="relative flex-1 sm:flex-none sm:w-48">
            <RefreshCw className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-sm bg-white focus:border-[#e5b93b] focus:outline-none"
            >
              <option value="all">All Status</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>
        </div>
        <p className="mt-3 text-xs text-slate-400">{filtered.length} of {total} products</p>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-12"><Spinner /></div>
      ) : (
        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden shadow-sm">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b bg-slate-50">
                <th className="p-4 font-semibold text-slate-600">Product</th>
                <th className="p-4 font-semibold text-slate-600">Price</th>
                <th className="p-4 font-semibold text-slate-600">Stock</th>
                <th className="p-4 font-semibold text-slate-600">Status</th>
                <th className="p-4 font-semibold text-slate-600 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-slate-400">No products found.</td>
                </tr>
              ) : (
                filtered.map((p) => {
                  const imageUrl = p.media.images[0];
                  const statusBadge = p.isActive
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    : 'bg-slate-100 text-slate-600 border border-slate-200';
                  let stockClass = 'text-emerald-600';
                  let stockLabel = `${p.stockCount} in stock`;
                  if (p.stockCount === 0) { stockClass = 'text-rose-600'; stockLabel = 'Out of stock'; }
                  else if (p.stockCount <= 5) { stockClass = 'text-amber-600'; stockLabel = `Low stock (${p.stockCount})`; }

                  return (
                    <tr key={p.id} className="border-b border-slate-100 hover:bg-slate-50 group">
                      <td className="p-4">
                        <div className="flex items-center gap-3">
                          {imageUrl ? (
                            <img
                              src={imageUrl}
                              alt={p.title}
                              className="w-10 h-10 rounded-lg object-cover bg-slate-100 border border-slate-200"
                              onError={(e) => { (e.target as HTMLImageElement).src = 'https://via.placeholder.com/80x80?text=IMG'; }}
                            />
                          ) : (
                            <div className="w-10 h-10 rounded-lg bg-slate-100 flex items-center justify-center border border-slate-200">
                              <ImageIcon className="h-4 w-4 text-slate-400" />
                            </div>
                          )}
                          <div className="min-w-0 flex-1">
                            <p className="font-semibold text-[#0b1320] truncate">{p.title}</p>
                            {p.brand && <p className="text-xs text-slate-500 truncate">{p.brand}</p>}
                            <a
                              href={`/admin/orders?productId=${p.id}`}
                              className="text-[10px] font-bold text-[#b47d11] hover:underline mt-0.5"
                              title="View orders containing this product"
                            >
                              View Orders
                            </a>
                          </div>
                        </div>
                      </td>
                      <td className="p-4 font-bold text-[#0b1320]">{naira(p.priceKobo)}</td>
                      <td className={`p-4 font-bold ${stockClass}`}>{stockLabel}</td>
                      <td className="p-4">
                        <button
                          onClick={(e) => { e.stopPropagation(); toggleStatus(p.id, p.isActive); }}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold border ${statusBadge}`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${p.isActive ? 'bg-emerald-600' : 'bg-slate-400'}`} />
                          {p.isActive ? 'Active' : 'Inactive'}
                        </button>
                      </td>
                      <td className="p-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={(e) => { e.stopPropagation(); openEdit(p); }}
                            className="p-2 rounded-lg text-slate-400 hover:text-[#b47d11] hover:bg-slate-100 transition-colors"
                            aria-label="Edit product"
                          >
                            <Edit2 className="h-4 w-4" />
                          </button>
                          <button
                            onClick={(e) => { e.stopPropagation(); duplicate(p.id); }}
                            className="p-2 rounded-lg text-slate-400 hover:text-[#e5b93b] hover:bg-slate-100 transition-colors"
                            aria-label="Duplicate product"
                          >
                            <Copy className="h-4 w-4" />
                          </button>
                          <button
                            onClick={(e) => { e.stopPropagation(); setDeleteId(p.id); }}
                            className="p-2 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                            aria-label="Delete product"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      )}

      {deleteId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm" onClick={() => setDeleteId(null)}>
          <div className="bg-white rounded-2xl p-6 shadow-xl max-w-sm w-full" onClick={(e) => e.stopPropagation()}>
            <h3 className="font-bold text-[#0b1320] mb-2">Delete Product?</h3>
            <p className="text-sm text-slate-600 mb-6">This cannot be undone. Related orders will keep their history.</p>
            <div className="flex gap-3">
              <button onClick={() => setDeleteId(null)} className="flex-1 py-2 rounded-xl border border-slate-200 text-sm font-bold text-slate-600 hover:bg-slate-50">Cancel</button>
              <button
                onClick={() => remove(deleteId!)}
                disabled={deleting}
                className="flex-1 py-2 rounded-xl bg-[#e5b93b] text-[#0b1320] text-sm font-bold hover:bg-[#d4a72c] disabled:opacity-50"
              >
                {deleting ? 'Deleting…' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}

      {drawerOpen && (
        <>
          <div className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm" onClick={closeDrawer} />
          <div className="fixed inset-y-0 right-0 z-50 w-full max-w-md bg-white shadow-2xl h-full flex flex-col" onClick={(e) => e.stopPropagation()}>
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <h2 className="font-bold text-[#0b1320]">{drawerMode === 'create' ? 'Create Product' : 'Edit Product'}</h2>
              <button onClick={closeDrawer} className="text-slate-400 hover:text-[#0b1320]"><X className="h-5 w-5" /></button>
            </div>
            <div className="flex-1 overflow-y-auto p-5">
              {error && (
                <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>
              )}
              <form onSubmit={submit} className="space-y-5">
                <div className="space-y-4">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Basic Info</h3>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-[#0b1320]">Title <span className="text-red-500">*</span></label>
                      <input
                        required
                        value={form.title}
                        onChange={(e) => setForm({ ...form, title: e.target.value })}
                        className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-[#e5b93b] focus:outline-none"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-[#0b1320]">Brand</label>
                      <input
                        value={form.brand}
                        onChange={(e) => setForm({ ...form, brand: e.target.value })}
                        className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-[#e5b93b] focus:outline-none"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-[#0b1320]">Description</label>
                    <textarea
                      value={form.description}
                      onChange={(e) => setForm({ ...form, description: e.target.value })}
                      rows={3}
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-[#e5b93b] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="space-y-4">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Media</h3>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-[#0b1320]">Image URL</label>
                      <div className="relative">
                        <input
                          ref={imageUrlRef}
                          value={form.imageUrl}
                          onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
                          placeholder="https://example.com/image.jpg"
                          className="w-full rounded-xl border border-slate-200 pr-10 pl-3 py-2 text-sm focus:border-[#e5b93b] focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => { imageUrlRef.current?.focus(); }}
                          className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#0b1320]"
                        >
                          <ImageIcon className="h-4 w-4" />
                        </button>
                      </div>
                      {form.imageUrl && (
                        <div className="mt-2 rounded-lg border border-slate-200 overflow-hidden">
                          <img
                            src={form.imageUrl}
                            alt="Preview"
                            className="w-full h-32 object-cover"
                            onError={(e) => { (e.target as HTMLImageElement).src = 'https://via.placeholder.com/400x200?text=Preview'; }}
                          />
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Pricing & Inventory</h3>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-[#0b1320]">Price (₦) <span className="text-red-500">*</span></label>
                      <input
                        required
                        type="number"
                        min="0"
                        step="0.01"
                        value={form.price}
                        onChange={(e) => setForm({ ...form, price: e.target.value })}
                        className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-[#e5b93b] focus:outline-none"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-[#0b1320]">Stock</label>
                      <input
                        type="number"
                        min="0"
                        value={form.stock}
                        onChange={(e) => setForm({ ...form, stock: e.target.value })}
                        className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-[#e5b93b] focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Organization</h3>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-[#0b1320]">Collection</label>
                      <select
                        value={form.collectionId}
                        onChange={(e) => setForm({ ...form, collectionId: e.target.value })}
                        className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-[#e5b93b] focus:outline-none"
                      >
                        <option value="">None</option>
                        {collectionOptions.map((c) => (
                          <option key={c.value} value={c.value}>{c.label}</option>
                        ))}
                      </select>
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-[#0b1320]">Tags</label>
                      <div className="flex flex-wrap gap-2">
                        {form.tags.map((tag) => (
                          <span key={tag} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#0b1320] text-[#e5b93b] text-[10px] font-bold">
                            {tag}
                            <button onClick={() => removeTag(tag)} className="ml-1 hover:opacity-70"><X className="h-3 w-3" /></button>
                          </span>
                        ))}
                        <input
                          value=""
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              const val = (e.target as HTMLInputElement).value;
                              addTag(val);
                              (e.target as HTMLInputElement).value = '';
                            }
                          }}
                          onChange={(e) => (e.target as HTMLInputElement).value = e.target.value}
                          placeholder="Type tag and press Enter…"
                          className="flex-1 min-w-[100px] rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-[#e5b93b] focus:outline-none"
                        />
                      </div>
                      <p className="text-[10px] text-slate-400">Press Enter to add each tag</p>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={form.isActive}
                        onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                        className="rounded border-slate-300 text-[#e5b93b] focus:ring-[#e5b93b]"
                      />
                      <span className="text-sm font-bold text-[#0b1320]">Active / Published</span>
                    </label>
                    <p className="text-[10px] text-slate-400">Inactive products are hidden from the storefront.</p>
                  </div>
                </div>

                <div className="mt-6 pt-4 border-t border-slate-100 flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={closeDrawer}
                    className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-bold text-slate-600 hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                  <button
                    disabled={saving}
                    type="submit"
                    className="px-6 py-2 rounded-xl bg-[#e5b93b] text-[#0b1320] text-sm font-bold hover:bg-[#d4a72c] disabled:opacity-50"
                  >
                    {saving ? 'Saving…' : drawerMode === 'create' ? 'Create Product' : 'Save Changes'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
