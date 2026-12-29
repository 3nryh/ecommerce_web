import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api } from '../../lib/api';
import { formatPrice } from '../../lib/format';
import { Spinner } from '../../components/ui/Spinner';
import { Modal } from '../../components/ui/Modal';
import { Search, Edit2, Trash2, Copy, X, Plus, Image as ImageIcon, Upload, RotateCcw, AlertCircle, RefreshCw, ChevronDown } from 'lucide-react';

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

type ProductsResponse = {
  products: Product[];
  total: number;
};

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000';

const PAGE_SIZES = [10, 25, 50];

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

function Combobox({ options, value, onChange, onAdd, placeholder, addLabel }: {
  options: { value: string; label: string }[];
  value: string;
  onChange: (value: string) => void;
  onAdd: (raw: string) => void;
  placeholder: string;
  addLabel: (raw: string) => string;
}) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const filtered = options.filter((o) => o.label.toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <div className="relative">
      <button type="button" onClick={() => setOpen((v) => !v)} className="w-full flex items-center justify-between gap-2 rounded-xl border border-[#e5e7eb] px-3 py-2 text-sm focus:border-[#e5b93b] focus:outline-none">
        <span className={value ? 'text-[#0b1320]' : 'text-slate-400'}>{options.find((o) => o.value === value)?.label || placeholder}</span>
        <ChevronDown className="h-4 w-4 text-slate-400 shrink-0" />
      </button>
      {open && (
        <div className="absolute z-30 mt-1 w-full overflow-hidden rounded-xl border border-[#e5e7eb] bg-white shadow-lg">
          <div className="border-b border-[#e5e7eb] p-2">
            <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search…" className="w-full rounded-lg border border-[#e5e7eb] px-2.5 py-1.5 text-sm focus:border-[#e5b93b] focus:outline-none" />
          </div>
          <div className="max-h-52 overflow-y-auto">
            {filtered.map((o) => (
              <button key={o.value} type="button" onClick={() => { onChange(o.value); setOpen(false); setQ(''); }} className="w-full px-3 py-2 text-left text-sm hover:bg-slate-50">{o.label}</button>
            ))}
            {filtered.length === 0 && (
              <button type="button" onClick={() => { onAdd(q); setOpen(false); setQ(''); }} className="w-full px-3 py-2 text-left text-sm font-bold text-[#b47d11] hover:bg-amber-50">{addLabel(q)}</button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export function AdminProducts() {
  const tableRef = useRef<HTMLDivElement>(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [products, setProducts] = useState<Product[]>([]);
  const [total, setTotal] = useState(0);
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

  const [brands, setBrands] = useState<string[]>([]);
  const [allSlugs, setAllSlugs] = useState<string[]>([]);
  const [slugTouched, setSlugTouched] = useState(false);
  const [tagInput, setTagInput] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [videoUrl, setVideoUrl] = useState('');

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const [pRes, cRes] = await Promise.all([
        api.admin.products.$get({
          query: {
            limit: String(pageSize),
            offset: String((page - 1) * pageSize),
            q: search || undefined,
            collectionId: collectionFilter === 'all' ? undefined : collectionFilter,
            status: statusFilter === 'all' ? undefined : statusFilter,
          },
        }),
        api.admin.collections.$get(),
      ]);
      if (!pRes.ok) throw new Error('Unable to load products');
      if (!cRes.ok) throw new Error('Unable to load collections');
      const data = (await pRes.json()) as ProductsResponse;
      setProducts(data.products);
      setTotal(data.total);
      setCollections(await cRes.json());
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to load');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void load(); }, [page, pageSize, search, collectionFilter, statusFilter]);

  useEffect(() => {
    if (!drawerOpen) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await api.admin.products.$get({ query: { limit: String(1000) } });
        if (res.ok && !cancelled) {
          const data = (await res.json()) as { products: Product[] };
          setAllSlugs(data.products.map((p) => p.slug));
          setBrands(Array.from(new Set(data.products.map((p) => p.brand).filter((b): b is string => Boolean(b)))));
        }
      } catch { /* ignore */ }
    })();
    return () => { cancelled = true; };
  }, [drawerOpen]);

  const collectionOptions = useMemo(
    () => collections.filter((c) => !c.slug?.startsWith('deleted')).map((c) => ({ value: c.id, label: c.name })),
    [collections]
  );

  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const start = Math.min((page - 1) * pageSize + 1, total);
  const end = Math.min(page * pageSize, total);

  const goToPage = (next: number) => {
    const target = Math.min(Math.max(1, next), pageCount);
    if (target !== page) {
      setPage(target);
      tableRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const openCreate = useCallback(() => {
    setDrawerMode('create');
    setEditingProduct(null);
    setForm({ title: '', slug: '', brand: '', description: '', collectionId: '', tags: [], images: [], videos: [], coverIndex: 0, price: '', compareAt: '', stock: '', isActive: true });
    setSlugTouched(false);
    setTagInput('');
    setImageUrl('');
    setVideoUrl('');
    document.body.style.overflow = 'hidden';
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
    setSlugTouched(true);
    setTagInput('');
    setImageUrl('');
    setVideoUrl('');
    document.body.style.overflow = 'hidden';
    setDrawerOpen(true);
  }, []);

  const closeDrawer = useCallback(() => {
    setDrawerOpen(false);
    setEditingProduct(null);
    document.body.style.overflow = '';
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
      setForm((prev) => ({ ...prev, coverIndex: prev.images.length - 1 }));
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

  const uniqueSlug = (base: string): string => {
    const b = base || 'item';
    const blocked = new Set(drawerMode === 'edit' && editingProduct ? allSlugs.filter((s) => s !== editingProduct.slug) : allSlugs);
    if (!blocked.has(b)) return b;
    for (let i = 2; i <= 99; i++) {
      const s = `${b}-${i}`;
      if (!blocked.has(s)) return s;
    }
    let suffix = '';
    const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
    for (let i = 0; i < 4; i++) suffix += chars[Math.floor(Math.random() * chars.length)];
    return `${b}-${suffix}`;
  };

  const regenerateSlug = () => {
    setSlugTouched(false);
    setForm((prev) => ({ ...prev, slug: uniqueSlug(slugify(prev.title)) }));
  };

  const addBrand = (raw: string) => {
    const name = raw.trim();
    if (!name) return;
    setBrands((prev) => (prev.includes(name) ? prev : [...prev, name]));
    setForm((prev) => ({ ...prev, brand: name }));
  };

  const addCategory = async (raw: string) => {
    const name = raw.trim();
    if (!name) return;
    const slug = slugify(name);
    try {
      const res = await api.admin.collections.$post({ json: { name, slug, description: '' } });
      if (!res.ok) throw new Error('Failed to create category');
      const created = (await res.json()) as Collection;
      setCollections((prev) => [...prev, created]);
      setForm((prev) => ({ ...prev, collectionId: created.id }));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to create category');
    }
  };

  const addImageUrl = () => {
    const u = imageUrl.trim();
    if (!u) return;
    setForm((prev) => ({ ...prev, images: [...prev.images, u] }));
    setImageUrl('');
  };

  const addVideoUrl = () => {
    const u = videoUrl.trim();
    if (!u) return;
    setForm((prev) => ({ ...prev, videos: [...prev.videos, u] }));
    setVideoUrl('');
  };

  const moveImage = (from: number, to: number) => {
    if (from === to) return;
    setForm((prev) => {
      const images = [...prev.images];
      const [removed] = images.splice(from, 1);
      images.splice(to, 0, removed);
      return { ...prev, images };
    });
  };

  const moveVideo = (from: number, to: number) => {
    if (from === to) return;
    setForm((prev) => {
      const videos = [...prev.videos];
      const [removed] = videos.splice(from, 1);
      videos.splice(to, 0, removed);
      return { ...prev, videos };
    });
  };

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
        slug: drawerMode === 'create' ? uniqueSlug(form.slug || slugify(form.title)) : form.slug,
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
      setPage(1);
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
      setPage(1);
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
    document.body.style.overflow = 'hidden';
  }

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

  const isMobile = () => window.innerWidth < 768;

  const mediaItems = [
    ...form.images.map((url, i) => ({ kind: 'image' as const, url, i })),
    ...form.videos.map((url, i) => ({ kind: 'video' as const, url, i })),
  ];
  const selling = Number(form.price || 0);
  const market = Number(form.compareAt || 0);
  const showBadge = market > 0 && selling > 0 && selling !== market;
  const discountPct = market > selling ? Math.round(((market - selling) / market) * 100) : 0;
  const markupPct = selling > market ? Math.round(((selling - market) / market) * 100) : 0;
  const stockCount = Number(form.stock) || 0;

  return (
    <div className="min-h-screen bg-[#f8fafc]">
      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
          <div>
            <h1 className="text-xl font-black text-[#0b1320]">Products</h1>
            <p className="text-xs text-slate-500">Manage your catalog inventory and pricing.</p>
          </div>
          <button
            onClick={openCreate}
            className="h-10 px-4 rounded-xl border border-[#e5e7eb] bg-white text-[#0b1320] text-sm font-semibold flex items-center gap-2 hover:bg-[#f3f4f6] hover:border-[#cbd5e1] transition-colors focus:outline-none focus:ring-2 focus:ring-[#e5b93b]"
          >
            <Plus className="h-4 w-4" /> Add Product
          </button>
        </div>

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 mb-6">
            {error}
          </div>
        )}

        {/* Stat cards */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-6">
          <div className="rounded-xl border border-[#e5e7eb] bg-white p-4">
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Total Products</p>
            <p className="text-2xl font-black text-[#0b1320]">{total}</p>
          </div>
          <div className="rounded-xl border border-[#e5e7eb] bg-white p-4">
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Active</p>
            <p className="text-2xl font-black text-emerald-600">{products.filter((p) => p.isActive).length}</p>
          </div>
          <div className="rounded-xl border border-[#e5e7eb] bg-white p-4">
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Low Stock (≤5)</p>
            <p className="text-2xl font-black text-amber-600">{products.filter((p) => p.stockCount > 0 && p.stockCount <= 5).length}</p>
          </div>
          <div className="rounded-xl border border-[#e5e7eb] bg-white p-4">
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Out of Stock</p>
            <p className="text-2xl font-black text-rose-600">{products.filter((p) => p.stockCount === 0).length}</p>
          </div>
        </div>

        {/* Toolbar */}
        <div className="rounded-xl border border-[#e5e7eb] bg-white p-4 shadow-sm mb-6">
          <div className="grid gap-3 sm:grid-cols-4 items-start sm:items-center">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                placeholder="Search by title or brand…"
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#e5e7eb] text-sm focus:border-[#e5b93b] focus:outline-none"
              />
            </div>
            <div className="relative flex-1">
              <AlertCircle className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <select
                value={collectionFilter}
                onChange={(e) => { setCollectionFilter(e.target.value); setPage(1); }}
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#e5e7eb] text-sm bg-white focus:border-[#e5b93b] focus:outline-none"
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
                onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#e5e7eb] text-sm bg-white focus:border-[#e5b93b] focus:outline-none"
              >
                <option value="all">All Status</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>
            <div className="flex gap-2 sm:justify-end">
              <label className="text-xs text-slate-500">Show</label>
              <select
                value={pageSize}
                onChange={(e) => { setPageSize(Number(e.target.value)); setPage(1); }}
                className="pl-3 pr-8 py-2 rounded-xl border border-[#e5e7eb] text-sm bg-white focus:border-[#e5b93b] focus:outline-none appearance-none"
              >
                {PAGE_SIZES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
              <label className="text-xs text-slate-500 ml-2">per page</label>
            </div>
          </div>
        </div>

        {/* Empty state */}
        {loading ? (
          <div className="flex items-center justify-center py-20"><Spinner /></div>
        ) : products.length === 0 ? (
          <div className="rounded-xl border border-[#e5e7eb] bg-white p-12 text-center">
            <p className="text-slate-400 text-sm">No products found.</p>
          </div>
        ) : (
          <div ref={tableRef}>
            {isMobile() ? (
              <div className="space-y-3">
                {products.map((p) => (
                  <div key={p.id} className="rounded-xl border border-[#e5e7eb] bg-white p-4 shadow-sm">
                    <div className="flex items-start gap-3">
                      {p.media.images[0] ? (
                        <img
                          src={p.media.images[0]}
                          alt={p.title}
                          className="w-20 h-20 rounded-lg object-cover bg-slate-100 border border-[#e5e7eb] shrink-0"
                          onError={(e) => { (e.target as HTMLImageElement).src = 'https://via.placeholder.com/200x200?text=IMG'; }}
                        />
                      ) : (
                        <div className="w-20 h-20 rounded-lg bg-slate-100 flex items-center justify-center border border-[#e5e7eb] shrink-0">
                          <ImageIcon className="h-5 w-5 text-slate-400" />
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="font-bold text-[#0b1320] text-sm truncate">{p.title}</p>
                        {p.brand && <p className="text-xs text-slate-500 truncate">{p.brand}</p>}
                        <p className="text-xs text-slate-500 truncate">{p.collectionId ? (collections.find((c) => c.id === p.collectionId)?.name ?? 'Uncategorized') : 'Uncategorized'}</p>
                        <div className="mt-2 flex items-baseline gap-1">
                          <span className="font-bold text-[#0b1320]">{naira(p.priceKobo)}</span>
                          {p.compareAtKobo && p.compareAtKobo > p.priceKobo && (
                            <>
                              <span className="text-xs line-through text-slate-400">{naira(p.compareAtKobo)}</span>
                              <span className="text-[10px] text-emerald-600 font-bold ml-1">-{Math.round(((p.compareAtKobo - p.priceKobo) / p.compareAtKobo) * 100)}%</span>
                            </>
                          )}
                        </div>
                        <div className="mt-2 flex items-center gap-1">
                          <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${p.isActive ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-slate-100 text-slate-600 border border-[#e5e7eb]'}`}>
                            {p.isActive ? 'Active' : 'Inactive'}
                          </span>
                          <span className={`text-xs font-bold ${p.stockCount === 0 ? 'text-rose-600' : p.stockCount <= 5 ? 'text-amber-600' : 'text-emerald-600'}`}>
                            {p.stockCount === 0 ? 'Out of stock' : p.stockCount <= 5 ? `Low stock (${p.stockCount})` : `${p.stockCount} in stock`}
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="mt-3 flex gap-2">
                      <button
                        onClick={(ev) => { ev.stopPropagation(); openEdit(p); }}
                        className="flex-1 py-2 rounded-lg border border-[#e5e7eb] text-xs font-semibold text-[#0b1320] hover:bg-slate-50 transition-colors"
                      >
                        Edit
                      </button>
                      <button
                        onClick={(ev) => { ev.stopPropagation(); duplicate(p.id); }}
                        className="px-3 py-2 rounded-lg border border-[#e5e7eb] text-xs font-semibold text-[#e5b93b] hover:bg-[#fdf3e3] transition-colors"
                      >
                        Duplicate
                      </button>
                      <button
                        onClick={(ev) => { ev.stopPropagation(); setDeleteId(p.id); }}
                        className="px-3 py-2 rounded-lg border border-[#e5e7eb] text-xs font-semibold text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-xl border border-[#e5e7eb] bg-white overflow-hidden shadow-sm">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#e5e7eb] bg-[#f8fafc]">
                      <th className="p-4 font-semibold text-slate-600">Product</th>
                      <th className="p-4 font-semibold text-slate-600">Category</th>
                      <th className="p-4 font-semibold text-slate-600">Price</th>
                      <th className="p-4 font-semibold text-slate-600">Stock</th>
                      <th className="p-4 font-semibold text-slate-600">Status</th>
                      <th className="p-4 font-semibold text-slate-600 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#e5e7eb]">
                    {products.map((p) => {
                      const cover = p.media.images[0];
                      const collectionName = p.collectionId ? (collections.find((c) => c.id === p.collectionId)?.name ?? 'Uncategorized') : 'Uncategorized';
                      let stockClass = 'text-emerald-600';
                      let stockLabel = `${p.stockCount} in stock`;
                      if (p.stockCount === 0) { stockClass = 'text-rose-600'; stockLabel = 'Out of stock'; }
                      else if (p.stockCount <= 5) { stockClass = 'text-amber-600'; stockLabel = `Low stock (${p.stockCount})`; }

                      return (
                        <tr key={p.id} className="border-b border-[#e5e7eb] hover:bg-[#f8fafc] group">
                          <td className="p-4">
                            <div className="flex items-center gap-3">
                              {cover ? (
                                <img
                                  src={cover}
                                  alt={p.title}
                                  className="w-10 h-10 rounded-lg object-cover bg-slate-100 border border-[#e5e7eb]"
                                  onError={(e) => { (e.target as HTMLImageElement).src = 'https://via.placeholder.com/80x80?text=IMG'; }}
                                />
                              ) : (
                                <div className="w-10 h-10 rounded-lg bg-slate-100 flex items-center justify-center border border-[#e5e7eb]">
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
                          <td className="p-4 text-sm text-slate-600">{collectionName}</td>
                          <td className="p-4 font-bold text-[#0b1320]">{naira(p.priceKobo)}</td>
                          <td className={`p-4 font-bold ${stockClass}`}>{stockLabel}</td>
                          <td className="p-4">
                            <button
                              onClick={(e) => { e.stopPropagation(); toggleStatus(p.id, p.isActive); }}
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold border ${p.isActive ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-slate-100 text-slate-600 border-[#e5e7eb]'}`}
                            >
                              <span className={`w-1.5 h-1.5 rounded-full ${p.isActive ? 'bg-emerald-600' : 'bg-slate-400'}`} />
                              {p.isActive ? 'Active' : 'Inactive'}
                            </button>
                          </td>
                          <td className="p-4 text-right">
                            <div className="flex items-center justify-end gap-2">
                              <button
                                onClick={(e) => { e.stopPropagation(); openEdit(p); }}
                                className="p-2 rounded-lg text-slate-400 hover:text-[#b47d11] hover:bg-[#f8fafc] transition-colors"
                                aria-label="Edit product"
                              >
                                <Edit2 className="h-4 w-4" />
                              </button>
                              <button
                                onClick={(e) => { e.stopPropagation(); duplicate(p.id); }}
                                className="p-2 rounded-lg text-slate-400 hover:text-[#e5b93b] hover:bg-[#f8fafc] transition-colors"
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
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* Pagination */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mt-6">
          <div className="text-xs text-slate-500">
            Showing <span className="font-bold text-[#0b1320]">{start}</span>–<span className="font-bold text-[#0b1320]">{end}</span> of <span className="font-bold text-[#0b1320]">{total}</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => goToPage(page - 1)}
              disabled={page === 1}
              className="h-9 px-3 rounded-lg border border-[#e5e7eb] text-sm font-semibold text-[#0b1320] disabled:opacity-40 disabled:cursor-not-allowed hover:bg-[#f8fafc] transition-colors"
            >
              Previous
            </button>
            <div className="flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((n) => {
                const show = n <= pageCount;
                if (!show) return null;
                const isCurrent = page === n;
                return (
                  <button
                    key={n}
                    onClick={() => goToPage(n)}
                    className={`h-9 w-9 rounded-lg text-sm font-semibold transition-colors ${isCurrent ? 'bg-[#0b1320] text-white' : 'border border-[#e5e7eb] text-[#0b1320] hover:bg-[#f8fafc]'}`}
                  >
                    {n}
                  </button>
                );
              })}
            </div>
            <button
              onClick={() => goToPage(page + 1)}
              disabled={page === pageCount}
              className="h-9 px-3 rounded-lg border border-[#e5e7eb] text-sm font-semibold text-[#0b1320] disabled:opacity-40 disabled:cursor-not-allowed hover:bg-[#f8fafc] transition-colors"
            >
              Next
            </button>
          </div>
        </div>

        {/* Delete product confirm */}
        {deleteId && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm" onClick={() => setDeleteId(null)}>
            <div className="bg-white rounded-2xl p-6 shadow-xl max-w-sm w-full" onClick={(e) => e.stopPropagation()}>
              <h3 className="font-bold text-[#0b1320] mb-2">Delete Product?</h3>
              <p className="text-sm text-slate-600 mb-6">This cannot be undone. Related orders will keep their history.</p>
              <div className="flex gap-3">
                <button onClick={() => setDeleteId(null)} className="flex-1 py-2 rounded-xl border border-[#e5e7eb] text-sm font-bold text-slate-600 hover:bg-[#f8fafc]">Cancel</button>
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

        {/* Edit panel drawer */}
        {drawerOpen && (
          <>
            <div className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm" onClick={closeDrawer} />
            <div className={`fixed inset-y-0 right-0 z-50 lg:w-[640px] w-full bg-white shadow-2xl h-full flex flex-col`} onClick={(e) => e.stopPropagation()}>
              <div className="p-5 border-b border-[#e5e7eb] flex items-center justify-between shrink-0">
                <h2 className="font-bold text-[#0b1320]">{drawerMode === 'create' ? 'Create Product' : 'Edit Product'}</h2>
                <button onClick={closeDrawer} className="text-slate-400 hover:text-[#0b1320] shrink-0"><X className="h-5 w-5" /></button>
              </div>
              <div className="flex-1 overflow-y-auto p-5">
                {error && (
                  <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>
                )}
                <form onSubmit={submit} className="flex-1 flex flex-col min-h-0 space-y-5">
                  <div className="space-y-5">
                    {/* Basic Info */}
                    <div className="space-y-4">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Basic Info</h3>
                      <div className="space-y-2">
                        <label className="text-xs font-bold text-[#0b1320]">Product Name <span className="text-red-500">*</span></label>
                        <input
                          required
                          value={form.title}
                          onChange={(e) => {
                            const v = e.target.value;
                            setForm((prev) => {
                              const next = { ...prev, title: v };
                              if (drawerMode === 'create' && !slugTouched) next.slug = uniqueSlug(slugify(v));
                              return next;
                            });
                          }}
                          className="w-full rounded-xl border border-[#e5e7eb] px-3 py-2 text-sm focus:border-[#e5b93b] focus:outline-none"
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-xs font-bold text-[#0b1320]">URL Slug</label>
                        <div className="relative">
                          <input
                            value={form.slug}
                            onChange={(e) => { setSlugTouched(true); setForm({ ...form, slug: e.target.value }); }}
                            placeholder="auto-generated from name"
                            className="w-full rounded-xl border border-[#e5e7eb] pr-12 pl-3 py-2 text-sm focus:border-[#e5b93b] focus:outline-none"
                          />
                          <button type="button" onClick={regenerateSlug} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#0b1320]"><RotateCcw className="h-4 w-4" /></button>
                        </div>
                        <div className="flex items-center gap-2 text-xs">
                          <span className="font-mono text-slate-400">{window.location.origin}/products/</span>
                          <span className="font-semibold text-[#0b1320]">{form.slug || '…'}</span>
                          <button type="button" onClick={() => copyText(productUrl(form.slug))} disabled={!form.slug} className="ml-auto text-[#b47d11] font-bold hover:underline disabled:opacity-30">Copy link</button>
                        </div>
                        <p className="text-[10px] text-slate-400">Auto-generated from the product name. Regenerate or append -2 / -x8k9 to keep it unique.</p>
                      </div>
                      <div className="grid gap-4 sm:grid-cols-2">
                        <div className="space-y-2">
                          <label className="text-xs font-bold text-[#0b1320]">Brand</label>
                          <Combobox
                            options={brands.map((b) => ({ value: b, label: b }))}
                            value={form.brand}
                            onChange={(v) => setForm({ ...form, brand: v })}
                            onAdd={addBrand}
                            placeholder="Select or type a brand…"
                            addLabel={(q) => `+ Add '${q}'`}
                          />
                        </div>
                        <div className="space-y-2">
                          <label className="text-xs font-bold text-[#0b1320]">Category</label>
                          <Combobox
                            options={collectionOptions}
                            value={form.collectionId}
                            onChange={(v) => setForm({ ...form, collectionId: v })}
                            onAdd={addCategory}
                            placeholder="Select or create a category…"
                            addLabel={(q) => `+ Create '${q}'`}
                          />
                        </div>
                      </div>
                      <div className="space-y-2">
                        <label className="text-xs font-bold text-[#0b1320]">Description</label>
                        <textarea
                          value={form.description}
                          onChange={(e) => setForm({ ...form, description: e.target.value })}
                          rows={3}
                          className="w-full rounded-xl border border-[#e5e7eb] px-3 py-2 text-sm focus:border-[#e5b93b] focus:outline-none"
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-xs font-bold text-[#0b1320]">Tags</label>
                        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[#e5e7eb] px-3 py-2 text-sm focus-within:border-[#e5b93b] focus-within:outline-none">
                          {form.tags.map((tag) => (
                            <span key={tag} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#0b1320] text-[#e5b93b] text-[10px] font-bold">
                              {tag}
                              <button type="button" onClick={() => removeTag(tag)} className="hover:opacity-70"><X className="h-3 w-3" /></button>
                            </span>
                          ))}
                          <input
                            value={tagInput}
                            onChange={(e) => setTagInput(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ',') {
                                e.preventDefault();
                                addTag(tagInput);
                                setTagInput('');
                              }
                            }}
                            placeholder="Type a tag, press Enter or ,"
                            className="flex-1 min-w-[120px] bg-transparent border-none text-sm focus:outline-none"
                          />
                        </div>
                        <p className="text-[10px] text-slate-400 mt-1">Press Enter or comma to add each tag</p>
                      </div>
                    </div>

                    {/* Media */}
                    <div className="space-y-4">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Media</h3>
                      <div className="grid gap-3 sm:grid-cols-2">
                        <div className="space-y-2">
                          <label className="text-xs font-bold text-[#0b1320]">Photo URL</label>
                          <div className="flex gap-2">
                            <input value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} placeholder="https://example.com/photo.jpg" className="flex-1 rounded-xl border border-[#e5e7eb] px-3 py-2 text-sm focus:border-[#e5b93b] focus:outline-none" />
                            <button type="button" onClick={addImageUrl} className="rounded-xl border border-[#e5e7eb] px-3 py-2 text-sm hover:bg-[#f8fafc]"><Plus className="h-4 w-4" /></button>
                          </div>
                        </div>
                        <div className="space-y-2">
                          <label className="text-xs font-bold text-[#0b1320]">Video URL</label>
                          <div className="flex gap-2">
                            <input value={videoUrl} onChange={(e) => setVideoUrl(e.target.value)} placeholder="https://example.com/video.mp4" className="flex-1 rounded-xl border border-[#e5e7eb] px-3 py-2 text-sm focus:border-[#e5b93b] focus:outline-none" />
                            <button type="button" onClick={addVideoUrl} className="rounded-xl border border-[#e5e7eb] px-3 py-2 text-sm hover:bg-[#f8fafc]"><Plus className="h-4 w-4" /></button>
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => document.getElementById('media-file-input')?.click()}
                        className="w-full py-3 rounded-xl border border-[#e5e7eb] border-dashed text-sm text-slate-600 hover:border-[#e5b93b] hover:text-[#0b1320] transition-colors flex items-center justify-center gap-2"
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
                      {(form.images.length + form.videos.length) === 0 ? (
                        <p className="text-xs text-slate-400">No media yet.</p>
                      ) : (
                        <div className="grid grid-cols-3 md:grid-cols-4 gap-2">
                          {mediaItems.map((item) => {
                            return (
                              <div key={`${item.kind}-${item.i}`} className="relative group rounded-xl border border-[#e5e7eb] bg-[#f8fafc] p-2 overflow-hidden">
                                {item.kind === 'image' ? (
                                  <>
                                    <img src={item.url} alt="" className="w-full h-20 rounded-lg object-cover" onError={(e) => { (e.target as HTMLImageElement).src = 'https://via.placeholder.com/200x200?text=IMG'; }} />
                                    {form.coverIndex === item.i && <span className="absolute top-1 left-1 rounded-full bg-emerald-500 px-1 py-0.5 text-[9px] text-white font-bold">Cover</span>}
                                  </>
                                ) : (
                                  <>
                                    <video src={item.url} preload="metadata" className="w-full h-20 rounded-lg object-cover bg-black" muted playsInline />
                                    <span className="absolute top-1 left-1 rounded-full bg-[#0b1320] px-1.5 py-0.5 text-[9px] text-white font-bold">VIDEO</span>
                                  </>
                                )}
                                <button type="button" onClick={() => (item.kind === 'image' ? removeImage(item.url) : removeVideo(item.url))} className="absolute -top-1 -right-1 rounded-full bg-red-500/90 p-1 text-white opacity-0 group-hover:opacity-100 transition-opacity" aria-label="Remove"><X className="h-3 w-3" /></button>
                                <div className="absolute bottom-1 left-1 -right-1 flex items-center justify-between gap-1 px-1">
                                  {item.kind === 'image' && (
                                    <>
                                      <button type="button" onClick={() => moveImage(item.i, Math.max(0, item.i - 1))} disabled={item.i === 0} className="px-1 py-0.5 rounded text-[9px] text-slate-400 hover:text-[#0b1320] disabled:opacity-30 disabled:pointer-events-none border border-transparent hover:border-slate-300 hover:bg-slate-100">↑</button>
                                      <button type="button" onClick={() => setCover(item.i)} className={`px-1 py-0.5 rounded text-[9px] ${form.coverIndex === item.i ? 'bg-[#0b1320] text-white' : 'text-slate-400 hover:bg-slate-200'}`} aria-label={form.coverIndex === item.i ? 'Cover image' : 'Set as cover'}>{form.coverIndex === item.i ? <RotateCcw className="h-3 w-3 fill-white" /> : <ImageIcon className="h-3 w-3" />}</button>
                                      <button type="button" onClick={() => moveImage(item.i, Math.min(form.images.length - 1, item.i + 1))} disabled={item.i === form.images.length - 1} className="px-1 py-0.5 rounded text-[9px] text-slate-400 hover:text-[#0b1320] disabled:opacity-30 disabled:pointer-events-none border border-transparent hover:border-slate-300 hover:bg-slate-100">↓</button>
                                    </>
                                  )}
                                  {item.kind === 'video' && (
                                    <>
                                      <button type="button" onClick={() => moveVideo(item.i, Math.max(0, item.i - 1))} disabled={item.i === 0} className="px-1 py-0.5 rounded text-[9px] text-slate-400 hover:text-[#0b1320] disabled:opacity-30 disabled:pointer-events-none border border-transparent hover:border-slate-300 hover:bg-slate-100">↑</button>
                                      <button type="button" onClick={() => moveVideo(item.i, Math.min(form.videos.length - 1, item.i + 1))} disabled={item.i === form.videos.length - 1} className="px-1 py-0.5 rounded text-[9px] text-slate-400 hover:text-[#0b1320] disabled:opacity-30 disabled:pointer-events-none border border-transparent hover:border-slate-300 hover:bg-slate-100">↓</button>
                                    </>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                    {/* Pricing & Stock */}
                    <div className="space-y-4">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Pricing & Stock</h3>
                      <div className="grid gap-4 sm:grid-cols-2">
                        <div className="space-y-2">
                          <label className="text-xs font-bold text-[#0b1320]">Selling Price (₦) <span className="text-red-500">*</span></label>
                          <input
                            required
                            type="number"
                            min="0"
                            step="0.01"
                            value={form.price}
                            onChange={(e) => setForm({ ...form, price: e.target.value })}
                            className="w-full rounded-xl border border-[#e5e7eb] px-3 py-2 text-sm focus:border-[#e5b93b] focus:outline-none"
                          />
                          {showBadge && market > selling && (
                            <span className="inline-flex items-center gap-1 mt-1 rounded-full bg-emerald-50 text-emerald-700 px-2 py-0.5 text-[10px] font-bold">-{discountPct}% OFF</span>
                          )}
                        </div>
                        <div className="space-y-2">
                          <label className="text-xs font-bold text-[#0b1320]">Market Price (₦)</label>
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            value={form.compareAt}
                            onChange={(e) => setForm({ ...form, compareAt: e.target.value })}
                            className="w-full rounded-xl border border-[#e5e7eb] px-3 py-2 text-sm focus:border-[#e5b93b] focus:outline-none"
                          />
                          {showBadge && selling > market && (
                            <span className="inline-flex items-center gap-1 mt-1 rounded-full bg-amber-50 text-amber-700 px-2 py-0.5 text-[10px] font-bold">+{markupPct}%</span>
                          )}
                        </div>
                      </div>
                      <div className="space-y-2">
                        <label className="text-xs font-bold text-[#0b1320]">Stock Available</label>
                        <input
                          type="number"
                          min="0"
                          value={form.stock}
                          onChange={(e) => setForm({ ...form, stock: e.target.value })}
                          className="w-full rounded-xl border border-[#e5e7eb] px-3 py-2 text-sm focus:border-[#e5b93b] focus:outline-none"
                        />
                        <p className={`mt-1 text-[10px] font-medium ${stockCount === 0 ? 'text-rose-600' : stockCount <= 5 ? 'text-amber-600' : 'text-emerald-600'}`}>
                          {stockCount === 0 ? 'Out of stock' : `In stock (${stockCount} units)`}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="mt-6 pt-4 border-t border-[#e5e7eb] flex items-center justify-between gap-3 shrink-0 sticky bottom-0 px-5 py-4 border-t border-[#e5e7eb] bg-white z-10">
                    <div className="flex items-center gap-2 text-xs">
                      <label className="flex items-center gap-2 text-xs font-bold text-[#0b1320] cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={form.isActive}
                          onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                          className="rounded border-slate-300 text-[#e5b93b] focus:ring-[#e5b93b]"
                        />
                        <span>Published</span>
                      </label>
                    </div>
                    <div className="flex gap-3">
                      <button
                        type="button"
                        onClick={closeDrawer}
                        className="px-4 py-2 rounded-xl border border-[#e5e7eb] text-sm font-bold text-slate-600 hover:bg-[#f8fafc]"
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
                  </div>
                </form>
              </div>
            </div>
          </>
        )}

        {/* Category dialog */}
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
                    className="w-full rounded-xl border border-[#e5e7eb] px-3 py-2 text-sm focus:border-[#e5b93b] focus:outline-none"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold text-[#0b1320]">URL Slug</label>
                  <input
                    value={categoryForm.slug}
                    onChange={(e) => setCategoryForm({ ...categoryForm, slug: e.target.value })}
                    placeholder="auto-generated"
                    className="w-full rounded-xl border border-[#e5e7eb] px-3 py-2 text-sm focus:border-[#e5b93b] focus:outline-none"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold text-[#0b1320]">Description</label>
                  <textarea
                    value={categoryForm.description}
                    onChange={(e) => setCategoryForm({ ...categoryForm, description: e.target.value })}
                    rows={2}
                    className="w-full rounded-xl border border-[#e5e7eb] px-3 py-2 text-sm focus:border-[#e5b93b] focus:outline-none"
                  />
                </div>
                <div className="flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={closeCategoryDialog}
                    className="px-4 py-2 rounded-xl border border-[#e5e7eb] text-sm font-bold text-slate-600 hover:bg-[#f8fafc]"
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
      </main>
    </div>
  );
}
