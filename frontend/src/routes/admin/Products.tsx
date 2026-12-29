import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api } from '../../lib/api';
import { formatPrice } from '../../lib/format';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Spinner } from '../../components/ui/Spinner';
import { Modal } from '../../components/ui/Modal';
import { Search, Edit2, Trash2, Copy, X, Plus, Image as ImageIcon, Video as VideoIcon, Upload, RotateCcw, AlertCircle, RefreshCw } from 'lucide-react';

type Product = {
  id: string;
  title: string;
  brand: string;
  slug: string;
  priceKobo: number;
  compareAtKobo: number | null;
  stockCount: number;
  collectionId: string | null;
  isActive: boolean;
  media: { images: string[]; videos: string[] };
  tags: string[];
  description: string;
};

type Collection = { id: string; slug: string; name: string; description: string };

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000';

const ITEMS_PER_PAGE = 12;

const naira = (kobo: number) => formatPrice(kobo);

const slugify = (value: string) =>
  value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'item';

function authHeaders(): Record<string, string> {
  const token = localStorage.getItem('hb_token');
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export function AdminProducts() {
  const listRef = useRef<HTMLDivElement>(null);
  const [currentPage, setCurrentPage] = useState(1);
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

  const [categoryDialog, setCategoryDialog] = useState<{ open: boolean; mode: 'create' | 'edit'; collection?: Collection }>({ open: false, mode: 'create' });
  const [categoryForm, setCategoryForm] = useState({ name: '', slug: '', description: '' });
  const [categorySaving, setCategorySaving] = useState(false);

  const [form, setForm] = useState({
    title: '',
    slug: '',
    brand: '',
    description: '',
    collectionId: '',
    tags: [] as string[],
    images: [] as string[],
    videos: [] as string[],
    coverIndex: 0,
    price: '',
    compareAt: '',
    stock: '',
    isActive: true,
  });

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
    () => collections.filter((c) => !c.slug?.startsWith('deleted')).map((c) => ({ value: c.id, label: c.name })),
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

  const pageCount = Math.max(1, Math.ceil(filtered.length / ITEMS_PER_PAGE));
  const paged = useMemo(
    () => filtered.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE),
    [filtered, currentPage]
  );

  useEffect(() => {
    if (currentPage > pageCount) setCurrentPage(pageCount);
  }, [currentPage, pageCount]);

  const goToPage = (next: number) => {
    const target = Math.min(Math.max(1, next), pageCount);
    setCurrentPage(target);
    requestAnimationFrame(() => listRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  };

  const total = products.length;
  const activeCount = products.filter((p) => p.isActive).length;
  const lowStock = products.filter((p) => p.stockCount > 0 && p.stockCount <= 5).length;
  const outOfStock = products.filter((p) => p.stockCount === 0).length;

  const openCreate = useCallback(() => {
    setDrawerMode('create');
    setEditingProduct(null);
    setForm({ title: '', slug: '', brand: '', description: '', collectionId: '', tags: [], images: [], videos: [], coverIndex: 0, price: '', compareAt: '', stock: '', isActive: true });
    setDrawerOpen(true);
  }, []);

  const openEdit = useCallback((product: Product) => {
    setDrawerMode('edit');
    setEditingProduct(product);
    setForm({
      title: product.title,
      slug: product.slug,
      brand: product.brand,
      description: product.description,
      collectionId: product.collectionId ?? '',
      tags: [...product.tags],
      images: [...product.media.images],
      videos: [...product.media.videos],
      coverIndex: 0,
      price: (product.priceKobo / 100).toString(),
      compareAt: product.compareAtKobo ? (product.compareAtKobo / 100).toString() : '',
      stock: product.stockCount.toString(),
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

  const removeImage = (url: string) => {
    setForm((prev) => ({ ...prev, images: prev.images.filter((u) => u !== url) }));
  };

  const removeVideo = (url: string) => {
    setForm((prev) => ({ ...prev, videos: prev.videos.filter((u) => u !== url) }));
  };

  const setCover = (index: number) => {
    setForm((prev) => ({ ...prev, coverIndex: index }));
  };

  async function handleFiles(files: File[], type: 'images' | 'videos') {
    const validImageTypes = ['image/jpeg', 'image/png', 'image/webp'];
    const validVideoTypes = ['video/mp4', 'video/webm'];
    const MAX_IMAGE = 5 * 1024 * 1024;
    const MAX_VIDEO = 50 * 1024 * 1024;

    for (const file of files) {
      const validTypes = type === 'images' ? validImageTypes : validVideoTypes;
      const maxSize = type === 'images' ? MAX_IMAGE : MAX_VIDEO;
      if (!validTypes.includes(file.type)) {
        setError(`${file.name}: unsupported type (${type === 'images' ? 'JPG, PNG, WebP' : 'MP4, WebM'})`);
        return;
      }
      if (file.size > maxSize) {
        setError(`${file.name} exceeds ${type === 'images' ? '5MB' : '50MB'} limit`);
        return;
      }
    }

    if (drawerMode === 'edit' && editingProduct) {
      await uploadMediaToProduct(editingProduct.id, files, type);
    } else {
      for (const file of files) {
        const url = URL.createObjectURL(file);
        setForm((prev) => ({ ...prev, [type]: [...prev[type], url] }));
      }
      setForm((prev) => ({ ...prev, coverIndex: form.images.length - 1 }));
    }
  }

  async function uploadMediaToProduct(productId: string, files: File[], type: 'images' | 'videos') {
    const formData = new FormData();
    for (const f of files) formData.append('files', f);
    try {
      const res = await fetch(`${API_URL}/admin/products/${productId}/media`, {
        method: 'POST',
        credentials: 'include',
        headers: authHeaders(),
        body: formData,
      });
      if (!res.ok) throw new Error('Upload failed');
      const json = await res.json();
      const media = json.media as { images: string[]; videos: string[] };
      setForm((prev) => ({ ...prev, [type]: [...prev[type], ...media[type]] }));
      if (editingProduct) setEditingProduct((p) => (p ? { ...p, media } : p));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Upload failed');
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const priceKobo = Math.round(Number(form.price || 0) * 100);
      const compareAtKobo = form.compareAt ? Math.round(Number(form.compareAt) * 100) : null;
      const media = { images: form.images.filter((u) => u.startsWith('http')), videos: form.videos.filter((u) => u.startsWith('http')) };
      const payload = {
        title: form.title,
        slug: drawerMode === 'create' ? (form.slug || slugify(form.title)) : form.slug,
        brand: form.brand || '',
        description: form.description || '',
        tags: form.tags,
        media,
        priceKobo,
        compareAtKobo,
        stockCount: Number(form.stock) || 0,
        collectionId: form.collectionId || null,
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
      slug: '',
      brand: product.brand,
      description: product.description,
      collectionId: product.collectionId ?? '',
      tags: [...product.tags],
      images: [...product.media.images],
      videos: [...product.media.videos],
      coverIndex: 0,
      price: (product.priceKobo / 100).toString(),
      compareAt: product.compareAtKobo ? (product.compareAtKobo / 100).toString() : '',
      stock: product.stockCount.toString(),
      isActive: false,
    });
    setDrawerMode('create');
    setDrawerOpen(true);
  }

  const openCategoryCreate = () => {
    setCategoryForm({ name: '', slug: '', description: '' });
    setCategoryDialog({ open: true, mode: 'create' });
  };

  const closeCategoryDialog = () => setCategoryDialog({ open: false, mode: 'create' });

  async function submitCategory(e: React.FormEvent) {
    e.preventDefault();
    setCategorySaving(true);
    setError(null);
    try {
      const slug = categoryForm.slug || slugify(categoryForm.name);
      if (categoryDialog.mode === 'create') {
        const res = await api.admin.collections.$post({ json: { name: categoryForm.name, slug, description: categoryForm.description } });
        if (!res.ok) throw new Error('Failed to create category');
      } else {
        const res = await api.admin.collections[':id'].$patch({
          param: { id: categoryDialog.collection!.id },
          json: { name: categoryForm.name, slug, description: categoryForm.description },
        });
        if (!res.ok) throw new Error('Failed to update category');
      }
      closeCategoryDialog();
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to save category');
    } finally {
      setCategorySaving(false);
    }
  }

  const copyText = (text: string) => {
    navigator.clipboard.writeText(text);
    setError(null);
  };

  const productUrl = (slug: string) => `${window.location.origin}/products/${slug}`;

  return (
    <div className="space-y-6 p-8 sm:p-10">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-[#0b1320]">Products</h1>
          <p className="text-sm text-slate-500">Manage your catalog inventory and pricing.</p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4 mr-2" /> Add Product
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
              onChange={(e) => { setSearch(e.target.value); setCurrentPage(1); }}
              placeholder="Search by title or brand…"
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-sm focus:border-[#e5b93b] focus:outline-none"
            />
          </div>
          <div className="relative flex-1">
            <AlertCircle className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <select
              value={collectionFilter}
              onChange={(e) => { setCollectionFilter(e.target.value); setCurrentPage(1); }}
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-sm bg-white focus:border-[#e5b93b] focus:outline-none"
            >
              <option value="all">All Categories</option>
              {collectionOptions.map((c) => (
                <option key={c.value} value={c.value}>{c.label}</option>
              ))}
            </select>
          </div>
          <div className="relative flex-1 sm:flex-none sm:w-48">
            <RefreshCw className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <select
              value={statusFilter}
              onChange={(e) => { setStatusFilter(e.target.value); setCurrentPage(1); }}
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
        <>
          <div ref={listRef} className="rounded-xl border border-slate-200 bg-white overflow-hidden shadow-sm">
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
                paged.map((p) => {
                  const cover = p.media.images[0];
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
                          {cover ? (
                            <img
                              src={cover}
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

          {filtered.length > ITEMS_PER_PAGE && (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-slate-200">
              <p className="text-xs text-slate-500">
                Showing {(currentPage - 1) * ITEMS_PER_PAGE + 1}–{Math.min(currentPage * ITEMS_PER_PAGE, filtered.length)} of {filtered.length} products
              </p>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => goToPage(currentPage - 1)}
                  disabled={currentPage === 1}
                  className="border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed rounded-lg px-3 py-1.5 text-xs font-medium"
                >
                  Previous
                </button>
                <span className="text-xs font-medium text-slate-600">Page {currentPage} of {pageCount}</span>
                <button
                  onClick={() => goToPage(currentPage + 1)}
                  disabled={currentPage === pageCount}
                  className="border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed rounded-lg px-3 py-1.5 text-xs font-medium"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </>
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
          <div className={`fixed inset-y-0 right-0 z-50 lg:w-[640px] w-full bg-white shadow-2xl h-full flex flex-col`} onClick={(e) => e.stopPropagation()}>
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
                      <label className="text-xs font-bold text-[#0b1320]">Product Name <span className="text-red-500">*</span></label>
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
                  <div className="space-y-2">
                    <label className="flex items-center gap-2 text-xs font-bold text-[#0b1320]">
                      <input
                        type="checkbox"
                        checked={form.isActive}
                        onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                        className="rounded border-slate-300 text-[#e5b93b] focus:ring-[#e5b93b]"
                      />
                      <span>Published / Active</span>
                    </label>
                    <p className="text-[10px] text-slate-400">Inactive products are hidden from the storefront.</p>
                  </div>
                </div>

                <div className="space-y-4">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">URL</h3>
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-[#0b1320]">URL Slug</label>
                    <div className="relative">
                      <input
                        value={form.slug}
                        onChange={(e) => setForm({ ...form, slug: e.target.value })}
                        disabled={drawerMode === 'edit'}
                        placeholder="auto-generated from name"
                        className={`w-full rounded-xl border border-slate-200 pr-28 pl-3 py-2 text-sm ${drawerMode === 'edit' ? 'bg-slate-50 text-slate-500' : 'focus:border-[#e5b93b] focus:outline-none'}`}
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const val = drawerMode === 'create' ? (form.slug || slugify(form.title)) : form.slug;
                          copyText(productUrl(val));
                        }}
                        disabled={!form.slug}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#0b1320] disabled:opacity-30"
                      >
                        <Copy className="h-4 w-4" />
                      </button>
                    </div>
                    <div className="flex items-center gap-2 text-xs">
                      <span className="font-mono text-slate-400">{window.location.origin}/products/</span>
                      <span className="font-semibold text-[#0b1320]">{form.slug || '…'}</span>
                      <button
                        onClick={() => window.open(productUrl(form.slug), '_blank')}
                        disabled={!form.slug}
                        className="ml-auto text-[#b47d11] font-bold hover:underline disabled:opacity-30"
                      >
                        Open
                      </button>
                    </div>
                    <p className="text-[10px] text-slate-400">
                      {drawerMode === 'edit' ? 'Slug is locked on existing products.' : 'Auto-generated from the product name. Add -2, -3 for duplicates.'}
                    </p>
                  </div>
                </div>

                <div className="space-y-4">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Media</h3>
                  <div className="space-y-3">
                    <button
                      type="button"
                      onClick={() => document.getElementById('media-file-input')?.click()}
                      className="w-full py-3 rounded-xl border border-slate-200 border-dashed text-sm text-slate-600 hover:border-[#e5b93b] hover:text-[#0b1320] transition-colors flex items-center justify-center gap-2"
                    >
                      <Upload className="h-4 w-4" /> Add photos or videos
                    </button>
                    <input
                      id="media-file-input"
                      type="file"
                      multiple
                      accept="image/jpeg,image/png,image/webp,video/mp4,video/webm"
                      className="hidden"
                      onChange={(e) => {
                        if (e.target.files) {
                          const images = Array.from(e.target.files).filter((f) => f.type.startsWith('image/'));
                          const videos = Array.from(e.target.files).filter((f) => f.type.startsWith('video/'));
                          if (images.length) void handleFiles(images, 'images');
                          if (videos.length) void handleFiles(videos, 'videos');
                        }
                      }}
                    />
                    {form.images.length > 0 && (
                      <div className="space-y-2">
                        <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Photos</p>
                        <div className="grid gap-2 grid-cols-3 md:grid-cols-4">
                          {form.images.map((url, i) => {
                            const isBlob = url.startsWith('blob:');
                            return (
                              <div key={i} className="relative group">
                                <img
                                  src={url}
                                  alt=""
                                  className="w-full h-20 rounded-lg object-cover border border-slate-200 bg-slate-50"
                                  onError={(e) => { (e.target as HTMLImageElement).src = 'https://via.placeholder.com/200x200?text=IMG'; }}
                                />
                                <button
                                  onClick={() => { if (!isBlob) removeImage(url); }}
                                  className="absolute -top-1 -right-1 rounded-full bg-red-500/90 p-1 text-white opacity-0 group-hover:opacity-100 transition-opacity"
                                  aria-label="Remove photo"
                                >
                                  <X className="h-3 w-3" />
                                </button>
                                <button
                                  onClick={() => setCover(i)}
                                  className="absolute bottom-1 left-1 rounded-full bg-black/60 p-1 text-white opacity-0 group-hover:opacity-100 transition-opacity"
                                  aria-label={form.coverIndex === i ? 'Cover image' : 'Set as cover'}
                                >
                                  {form.coverIndex === i ? <RotateCcw className="h-3 w-3 fill-white" /> : <ImageIcon className="h-3 w-3" />}
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                    {form.videos.length > 0 && (
                      <div className="space-y-2">
                        <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Videos</p>
                        <div className="space-y-1">
                          {form.videos.map((url, i) => (
                            <div key={i} className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 p-2">
                              <VideoIcon className="h-5 w-5 text-slate-400 shrink-0" />
                              <span className="text-xs text-slate-500 truncate flex-1">Video {i + 1}</span>
                              <button onClick={() => removeVideo(url)} className="text-slate-400 hover:text-red-600"><X className="h-3 w-3" /></button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                <div className="space-y-4">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Pricing & Inventory</h3>
                  <div className="grid gap-4 sm:grid-cols-3">
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-[#0b1320]">Selling Price (₦) <span className="text-red-500">*</span></label>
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
                      <label className="text-xs font-bold text-[#0b1320]">Market Price (₦)</label>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={form.compareAt}
                        onChange={(e) => setForm({ ...form, compareAt: e.target.value })}
                        className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-[#e5b93b] focus:outline-none"
                      />
                      {form.compareAt && Number(form.compareAt) > Number(form.price || 0) && (
                        <p className="text-[10px] text-emerald-600 font-medium">Discount shown on storefront</p>
                      )}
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
                      <label className="text-xs font-bold text-[#0b1320]">Category</label>
                      <div className="relative">
                        <select
                          value={form.collectionId}
                          onChange={(e) => setForm({ ...form, collectionId: e.target.value })}
                          className="w-full rounded-xl border border-slate-200 pr-12 pl-3 py-2 text-sm focus:border-[#e5b93b] focus:outline-none"
                        >
                          <option value="">None</option>
                          {collectionOptions.map((c) => (
                            <option key={c.value} value={c.value}>{c.label}</option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={openCategoryCreate}
                          className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] font-bold text-[#e5b93b] hover:text-[#d4a72c]"
                        >
                          + New category
                        </button>
                      </div>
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
                          placeholder="Type tag, press Enter"
                          className="flex-1 min-w-[100px] rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-[#e5b93b] focus:outline-none"
                        />
                      </div>
                      <p className="text-[10px] text-slate-400">Press Enter to add each tag</p>
                    </div>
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

      {categoryDialog.open && (
        <Modal onClose={closeCategoryDialog}>
          <div className="space-y-4">
            <h3 className="font-bold text-[#0b1320]">{categoryDialog.mode === 'create' ? 'New Category' : 'Edit Category'}</h3>
            <form onSubmit={submitCategory} className="space-y-4">
              <div className="space-y-2">
                <label className="text-xs font-bold text-[#0b1320]">Category Name <span className="text-red-500">*</span></label>
                <input
                  required
                  value={categoryForm.name}
                  onChange={(e) => setCategoryForm({ ...categoryForm, name: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-[#e5b93b] focus:outline-none"
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-bold text-[#0b1320]">URL Slug</label>
                <input
                  value={categoryForm.slug}
                  onChange={(e) => setCategoryForm({ ...categoryForm, slug: e.target.value })}
                  placeholder="auto-generated"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-[#e5b93b] focus:outline-none"
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-bold text-[#0b1320]">Description</label>
                <textarea
                  value={categoryForm.description}
                  onChange={(e) => setCategoryForm({ ...categoryForm, description: e.target.value })}
                  rows={2}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-[#e5b93b] focus:outline-none"
                />
              </div>
              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={closeCategoryDialog}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-bold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  disabled={categorySaving}
                  type="submit"
                  className="px-6 py-2 rounded-xl bg-[#e5b93b] text-[#0b1320] text-sm font-bold hover:bg-[#d4a72c] disabled:opacity-50"
                >
                  {categorySaving ? 'Saving…' : categoryDialog.mode === 'create' ? 'Create Category' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </Modal>
      )}
    </div>
  );
}
