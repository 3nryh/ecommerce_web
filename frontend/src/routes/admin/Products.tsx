import { useCallback, useEffect, useMemo, useRef, useState, type ComponentType } from 'react';
import { createPortal } from 'react-dom';
import { api } from '../../lib/api';
import { formatPrice } from '../../lib/format';
import { Spinner } from '../../components/ui/Spinner';
import { Search, Edit2, Trash2, Copy, X, Plus, Image as ImageIcon, Play, Upload, RotateCcw, ChevronDown, CheckCircle2, Tag, Eye } from 'lucide-react';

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
  createdAt: string;
  deletedAt?: string | null;
};

type Collection = { id: string; slug: string; name: string; description: string; productCount?: number };

type ProductsResponse = {
  products: Product[];
  total: number;
  stats: { all: number; active: number; lowStock: number; outOfStock: number; deleted: number };
};

type BrandItem = { name: string; count: number };
type TagItem = { name: string; count: number };

const PRESET_TAGS = ['Hot', 'New', 'Exclusive', 'Limited'] as const;

const naira = (kobo: number) => formatPrice(kobo);

const slugify = (value: string) =>
  value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'item';

const fileToDataUrl = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

const compressImage = (file: File, maxDim = 1200, quality = 0.8): Promise<File> =>
  new Promise((resolve) => {
    if (!file.type.startsWith('image/')) { resolve(file); return; }
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      let { width, height } = img;
      if (width > maxDim || height > maxDim) {
        const scale = maxDim / Math.max(width, height);
        width = Math.round(width * scale);
        height = Math.round(height * scale);
      }
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d')!;
      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob((blob) => {
        if (blob) resolve(new File([blob], file.name, { type: 'image/jpeg' }));
        else resolve(file);
      }, 'image/jpeg', quality);
    };
    img.onerror = () => { URL.revokeObjectURL(url); resolve(file); };
    img.src = url;
  });

const normalize = (value: string) => value.toLowerCase().replace(/\s+/g, ' ');

function Combobox({ options, value, onChange, onAdd, placeholder, addLabel }: {
  options: { value: string; label: string }[];
  value: string;
  onChange: (value: string) => void;
  onAdd: (raw: string) => void | Promise<void>;
  placeholder: string;
  addLabel: (raw: string) => string;
}) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const [adding, setAdding] = useState(false);
  const [newName, setNewName] = useState('');
  const [addError, setAddError] = useState('');
  const [position, setPosition] = useState<{ top: number; left: number; width: number } | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const filtered = options.filter((o) => o.label.toLowerCase().includes(q.trim().toLowerCase()));

  useEffect(() => {
    if (!open) return;
    const update = () => {
      const rect = triggerRef.current?.getBoundingClientRect();
      if (rect) setPosition({ top: rect.bottom + 4, left: rect.left, width: rect.width });
    };
    update();
    const onScroll = () => update();
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!triggerRef.current?.contains(target) && !listRef.current?.contains(target)) setOpen(false);
    };
    window.addEventListener('scroll', onScroll, true);
    window.addEventListener('resize', onScroll);
    document.addEventListener('pointerdown', onPointerDown);
    return () => {
      window.removeEventListener('scroll', onScroll, true);
      window.removeEventListener('resize', onScroll);
      document.removeEventListener('pointerdown', onPointerDown);
    };
  }, [open]);

  const selectedLabel = options.find((o) => o.value === value)?.label || placeholder;

  const handleAdd = async () => {
    const name = newName.trim();
    if (!name) { setAddError('Name is required'); return; }
    setAddError('');
    try {
      const result = onAdd(name);
      if (result && typeof result.then === 'function') await result;
      setAdding(false);
      setNewName('');
      setQ('');
      setOpen(false);
    } catch (e) {
      setAddError(e instanceof Error ? e.message : 'Failed to add');
    }
  };

  const list = open && position ? createPortal(
    <div ref={listRef} style={{ top: position.top, left: position.left, width: position.width, zIndex: 105 }} className="fixed overflow-hidden rounded-xl border border-[#e5e7eb] bg-white shadow-lg">
      <div className="border-b border-[#e5e7eb] p-2">
        <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search…" className="w-full rounded-lg border border-[#e5e7eb] px-2.5 py-1.5 text-sm focus:border-[#e5b93b] focus:outline-none" />
      </div>
      <div className="max-h-52 overflow-y-auto">
        {filtered.map((o) => (
          <button key={o.value} type="button" onClick={() => { onChange(o.value); setOpen(false); setQ(''); }} className="w-full px-3 py-2 text-left text-sm hover:bg-slate-50">{o.label}</button>
        ))}
        {filtered.length === 0 && (
          <div className="px-3 py-2 text-[10px] text-slate-400">No results</div>
        )}
      </div>
      <div className="border-t border-[#e5e7eb] p-3">
        {adding ? (
          <div className="space-y-2">
            <input
              autoFocus
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleAdd(); } }}
              placeholder="Enter name"
              className="w-full rounded-lg border border-[#e5e7eb] px-2.5 py-1.5 text-sm focus:border-[#e5b93b] focus:outline-none"
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleAdd}
                disabled={!newName.trim()}
                className="flex-1 py-2 rounded-xl border border-transparent bg-[#e5b93b] text-[#0b1320] text-sm font-bold disabled:opacity-50 disabled:cursor-not-allowed hover:bg-[#d4a72c]"
              >
                Save
              </button>
              <button
                type="button"
                onClick={() => { setAdding(false); setNewName(''); setAddError(''); }}
                className="flex-1 py-2 rounded-xl border border-[#e5e7eb] text-sm font-bold text-slate-600 hover:bg-[#f8fafc]"
              >
                Cancel
              </button>
            </div>
            {addError && <p className="text-[10px] text-red-600">{addError}</p>}
          </div>
        ) : (
          <button
            type="button"
            onClick={() => { setAdding(true); setQ(''); setAddError(''); }}
            className="w-full px-3 py-2 text-left text-sm font-bold text-[#b47d11] hover:bg-amber-50"
          >
            {addLabel(q)}
          </button>
        )}
      </div>
    </div>, document.body) : null;

  return (
    <div className="relative">
      <button ref={triggerRef} type="button" onClick={() => setOpen((v) => !v)} className="w-full flex items-center justify-between gap-2 rounded-xl border border-[#e5e7eb] px-3 py-2 text-sm focus:border-[#e5b93b] focus:outline-none">
        <span className={value ? 'text-[#0b1320]' : 'text-slate-400'}>{selectedLabel}</span>
        <ChevronDown className="h-4 w-4 text-slate-400 shrink-0" />
      </button>
      {list}
    </div>
  );
}

function RowAction({ icon: Icon, label, onClick, tone = 'neutral', disabled = false }: {
  icon: ComponentType<{ className?: string }>;
  label: string;
  onClick: () => void;
  tone?: 'neutral' | 'danger' | 'success';
  disabled?: boolean;
}) {
  const tones = {
    neutral: 'text-slate-500 hover:text-[#b47d11] hover:bg-[#f8fafc]',
    danger: 'text-slate-500 hover:text-red-600 hover:bg-red-50',
    success: 'text-slate-500 hover:text-emerald-600 hover:bg-emerald-50',
  } as const;
  return (
    <button
      type="button"
      onClick={onClick}
      title={label}
      aria-label={label}
      disabled={disabled}
      className={`inline-flex h-9 w-9 items-center justify-center rounded-lg transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${tones[tone]}`}
    >
      <Icon className="h-4 w-4" />
    </button>
  );
}

export function AdminProducts() {
  const tableRef = useRef<HTMLDivElement>(null);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(10);
  const [products, setProducts] = useState<Product[]>([]);
  const [total, setTotal] = useState(0);
  const [collections, setCollections] = useState<Collection[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerMode, setDrawerMode] = useState<'create' | 'edit'>('create');
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [saving, setSaving] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [batchDeleteResult, setBatchDeleteResult] = useState<{ succeeded: number; failed: number } | null>(null);

  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [batchDialogOpen, setBatchDialogOpen] = useState(false);

  const [manageDialogOpen, setManageDialogOpen] = useState(false);
  const [manageTab, setManageTab] = useState<'products' | 'brands' | 'categories' | 'tags'>('products');
  const [brands, setBrands] = useState<BrandItem[]>([]);
  const [tags, setTags] = useState<TagItem[]>([]);
  const [createdTags, setCreatedTags] = useState<string[]>([]);
  const [manageLoading, setManageLoading] = useState(false);

  const [manageProducts, setManageProducts] = useState<Product[]>([]);
  const [manageTotal, setManageTotal] = useState(0);
  const [managePage, setManagePage] = useState(1);
  const [managePageSize] = useState(10);
  const [manageSearch, setManageSearch] = useState('');
  const [manageSort, setManageSort] = useState<'newest' | 'oldest' | 'priceAsc' | 'priceDesc'>('newest');
  const [manageStatus, setManageStatus] = useState<'active' | 'deleted' | 'all'>('active');
  const [manageSelected, setManageSelected] = useState<Set<string>>(new Set());
  const [manageBatchResult, setManageBatchResult] = useState<{ succeeded: number; failed: number } | null>(null);
  const [manageBatchDialog, setManageBatchDialog] = useState(false);
  const [viewingProduct, setViewingProduct] = useState<Product | null>(null);
  const [manageConfirm, setManageConfirm] = useState<{ kind: 'delete' | 'restore'; product: Product } | null>(null);

  const [stats, setStats] = useState({ all: 0, active: 0, lowStock: 0, outOfStock: 0, deleted: 0 });

  const [mainTab, setMainTab] = useState<'added' | 'deleted'>('added');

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

  const [productBrands, setProductBrands] = useState<string[]>([]);
  const [createdBrands, setCreatedBrands] = useState<string[]>([]);
  const [allSlugs, setAllSlugs] = useState<string[]>([]);
  const [pendingUploads, setPendingUploads] = useState<Array<{ file: File; type: 'images' | 'videos' }>>([]);
  const [uploadPhase, setUploadPhase] = useState<'idle' | 'converting' | 'saving' | 'done'>('idle');

  useEffect(() => {
    try {
      const stored = localStorage.getItem('hb_created_brands');
      if (stored) setCreatedBrands(JSON.parse(stored));
    } catch { /* ignore */ }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem('hb_created_brands', JSON.stringify(createdBrands));
    } catch { /* ignore */ }
  }, [createdBrands]);

  useEffect(() => {
    setManagePage(1);
    setManageSelected(new Set());
    void refreshManageList();
  }, [manageTab]);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const [pRes, cRes] = await Promise.all([
        api.admin.products.$get({
          query: {
            limit: String(pageSize),
            offset: String((page - 1) * pageSize),
            status: mainTab === 'deleted' ? 'deleted' : undefined,
          },
        }),
        api.admin.collections.$get(),
      ]);
      if (!pRes.ok) throw new Error('Unable to load products');
      if (!cRes.ok) throw new Error('Unable to load collections');
      const data = (await pRes.json()) as ProductsResponse;
      setProducts(data.products);
      setTotal(data.total);
      if (data.stats) setStats(data.stats);
      setCollections(await cRes.json());
      setSelectedIds(new Set());
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to load');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void load(); }, [page, pageSize, mainTab]);

  useEffect(() => {
    if (!drawerOpen) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await api.admin.products.$get({ query: { limit: String(1000) } });
        if (res.ok && !cancelled) {
          const data = (await res.json()) as { products: Product[] };
          setAllSlugs(data.products.map((p) => p.slug));
          setProductBrands(Array.from(new Set(data.products.map((p) => p.brand).filter((b): b is string => Boolean(b)))));
        }
      } catch { /* ignore */ }
    })();
    return () => { cancelled = true; };
  }, [drawerOpen]);

  useEffect(() => {
    if (!manageDialogOpen) return;
    let cancelled = false;
    (async () => {
      setManageLoading(true);
      try {
        const [bRes, cRes, tRes] = await Promise.all([
          api.admin.brands.$get(),
          api.admin.collections.$get(),
          api.admin.tags.$get(),
        ]);
        if (!cancelled) {
          if (bRes.ok) setBrands((await bRes.json()) as BrandItem[]);
          if (cRes.ok) setCollections((await cRes.json()) as Collection[]);
          if (tRes.ok) setTags((await tRes.json()) as TagItem[]);
        }
      } catch { /* ignore */ } finally {
        setManageLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [manageDialogOpen, manageTab]);

  useEffect(() => {
    if (!manageDialogOpen || manageTab !== 'products') return;
    let cancelled = false;
    (async () => {
      setManageLoading(true);
      try {
        const res = await api.admin.products.$get({
          query: {
            limit: String(500),
            offset: '0',
            status: manageStatus === 'deleted' ? 'deleted' : manageStatus === 'active' ? 'active' : undefined,
            q: manageSearch || undefined,
          },
        });
        if (res.ok && !cancelled) {
          const data = (await res.json()) as ProductsResponse;
          setManageProducts(data.products);
          setManageTotal(data.total);
        }
      } catch { /* ignore */ } finally {
        if (!cancelled) setManageLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [manageDialogOpen, manageTab, manageStatus, manageSearch]);

  const collectionOptions = useMemo(
    () => collections.filter((c) => !c.slug?.startsWith('deleted')).map((c) => ({ value: c.id, label: c.name })),
    [collections]
  );

  const allBrands = useMemo(() => [...new Set([...productBrands, ...createdBrands])], [productBrands, createdBrands]);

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

  const clearFieldError = (field: string) => {
    if (fieldErrors[field]) {
      setFieldErrors((prev) => {
        const copy = { ...prev };
        delete copy[field];
        return copy;
      });
    }
  };

  const openCreate = useCallback(() => {
    setSuccess(null);
    setFieldErrors({});
    setDrawerMode('create');
    setEditingProduct(null);
    setUploadPhase('idle');
    setPendingUploads([]);
    setForm({ title: '', slug: '', brand: '', description: '', collectionId: '', tags: [], images: [], videos: [], coverIndex: 0, price: '', compareAt: '', stock: '', isActive: true });
    document.body.style.overflow = 'hidden';
    setDrawerOpen(true);
  }, []);

  const openEdit = useCallback((product: Product) => {
    setSuccess(null);
    setFieldErrors({});
    setDrawerMode('edit');
    setEditingProduct(product);
    setUploadPhase('idle');
    setPendingUploads([]);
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
    document.body.style.overflow = 'hidden';
    setDrawerOpen(true);
  }, []);

  const closeDrawer = useCallback(() => {
    setDrawerOpen(false);
    setEditingProduct(null);
    setFieldErrors({});
    setUploadPhase('idle');
    setPendingUploads([]);
    document.body.style.overflow = '';
  }, []);

  const closeManage = useCallback(() => {
    setManageDialogOpen(false);
    setViewingProduct(null);
    setManageConfirm(null);
    if (drawerOpen) closeDrawer();
  }, [drawerOpen, closeDrawer]);

  useEffect(() => {
    if (manageDialogOpen) return;
    if (drawerOpen) closeDrawer();
    setViewingProduct(null);
    setManageConfirm(null);
  }, [manageDialogOpen, drawerOpen, closeDrawer]);

  const collectionNameFor = (id: string | null) =>
    id ? (collections.find((c) => c.id === id)?.name ?? 'Uncategorized') : 'Uncategorized';

  const toggleTag = (tag: string) => {
    clearFieldError('tags');
    setForm((prev) => ({
      ...prev,
      tags: prev.tags.includes(tag)
        ? prev.tags.filter((t) => t !== tag)
        : [...prev.tags, tag],
    }));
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

  const handleFileInput = async (e: React.ChangeEvent<HTMLInputElement>) => {
    clearFieldError('media');
    const files = Array.from(e.target.files || []);
    const images = files.filter((f) => f.type.startsWith('image/'));
    const videos = files.filter((f) => f.type.startsWith('video/'));
    const all = [...images, ...videos];

    const validImageTypes = ['image/jpeg', 'image/png', 'image/webp'];
    const validVideoTypes = ['video/mp4', 'video/webm'];
    const MAX_IMAGE = 5 * 1024 * 1024;
    const MAX_VIDEO = 50 * 1024 * 1024;

    for (const f of all) {
      const validTypes = f.type.startsWith('image/') ? validImageTypes : validVideoTypes;
      const maxSize = f.type.startsWith('image/') ? MAX_IMAGE : MAX_VIDEO;
      if (!validTypes.includes(f.type)) {
        setError(`${f.name}: unsupported type`);
        return;
      }
      if (f.size > maxSize) {
        setError(`${f.name} exceeds ${f.type.startsWith('image/') ? '5MB' : '50MB'} limit`);
        return;
      }
    }

    const newPending: Array<{ file: File; type: 'images' | 'videos' }> = [];
    const uniqueImages = images.filter((f) => !pendingUploads.find((p) => p.type === 'images' && p.file.name === f.name && p.file.size === f.size));
    const uniqueVideos = videos.filter((f) => !pendingUploads.find((p) => p.type === 'videos' && p.file.name === f.name && p.file.size === f.size));

    const compressedImages = await Promise.all(uniqueImages.map((f) => compressImage(f)));
    const imageUrls: string[] = [];
    for (let i = 0; i < compressedImages.length; i++) {
      const compressed = compressedImages[i];
      const url = URL.createObjectURL(compressed);
      imageUrls.push(url);
      newPending.push({ file: compressed, type: 'images' });
    }
    setForm((prev) => ({ ...prev, images: [...prev.images, ...imageUrls] }));

    for (const f of uniqueVideos) {
      const url = URL.createObjectURL(f);
      newPending.push({ file: f, type: 'videos' });
      setForm((prev) => ({ ...prev, videos: [...prev.videos, url] }));
    }
    setForm((prev) => ({ ...prev, coverIndex: Math.max(0, (prev.images.length + uniqueImages.length) - 1) }));
    setPendingUploads((prev) => [...prev, ...newPending]);
  };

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

  const addBrand = async (raw: string) => {
    const name = raw.trim();
    if (!name) throw new Error('Brand name is required');
    const normalized = normalize(name);
    if (allBrands.some((b) => normalize(b) === normalized)) throw new Error('Brand already exists');
    setCreatedBrands((prev) => [...prev, name]);
    setForm((prev) => ({ ...prev, brand: name }));
  };

  const addCategory = async (raw: string) => {
    const name = raw.trim();
    if (!name) throw new Error('Category name is required');
    const normalized = normalize(name);
    if (collections.some((c) => normalize(c.name) === normalized)) throw new Error('Category already exists');
    const slug = slugify(name);
    const res = await api.admin.collections.$post({ json: { name, slug, description: '' } });
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      throw new Error((body as { message?: string }).message ?? 'Failed to create category');
    }
    const created = (await res.json()) as Collection;
    setCollections((prev) => [...prev, created]);
    setForm((prev) => ({ ...prev, collectionId: created.id }));
  };

  const addTag = async (raw: string) => {
    const name = raw.trim();
    if (!name) throw new Error('Tag name is required');
    const normalized = normalize(name);
    const allTags = [...tags.map((t) => t.name), ...createdTags];
    if (allTags.some((t) => normalize(t) === normalized)) throw new Error('Tag already exists');
    setCreatedTags((prev) => [...prev, name]);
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
    setError(null);
    setFieldErrors({});

    let invalid = false;
    if (!form.title.trim()) {
      setFieldErrors((prev) => ({ ...prev, title: 'Product name is required' }));
      invalid = true;
    }
    if (!form.brand.trim()) {
      setFieldErrors((prev) => ({ ...prev, brand: 'Brand is required' }));
      invalid = true;
    }
    if (!form.description.trim()) {
      setFieldErrors((prev) => ({ ...prev, description: 'Description is required' }));
      invalid = true;
    }
    if (!form.collectionId) {
      setFieldErrors((prev) => ({ ...prev, collectionId: 'Category is required' }));
      invalid = true;
    }
    if (form.tags.length === 0) {
      setFieldErrors((prev) => ({ ...prev, tags: 'Select at least one tag' }));
      invalid = true;
    }
    const priceVal = Number(form.price);
    if (!form.price.trim() || !Number.isFinite(priceVal) || priceVal < 0) {
      setFieldErrors((prev) => ({ ...prev, price: 'Enter a valid selling price' }));
      invalid = true;
    }
    if (!form.stock.trim() || !Number.isFinite(Number(form.stock)) || Number(form.stock) < 0) {
      setFieldErrors((prev) => ({ ...prev, stock: 'Stock quantity is required' }));
      invalid = true;
    }
    if ((form.images.length + form.videos.length) === 0) {
      setFieldErrors((prev) => ({ ...prev, media: 'Add at least one photo or video' }));
      invalid = true;
    }
    if (invalid) return;

    setSaving(true);
    setUploadPhase('converting');
    try {
      const priceKobo = Math.round(priceVal * 100);
      const compareAtKobo = form.compareAt ? Math.round(Number(form.compareAt) * 100) : null;
      const isCreate = drawerMode === 'create';

      const pending = [...pendingUploads];
      setPendingUploads([]);
      const newImageUrls = await Promise.all(
        pending.filter((p) => p.type === 'images').map((p) => fileToDataUrl(p.file)),
      );
      const newVideoUrls = await Promise.all(
        pending.filter((p) => p.type === 'videos').map((p) => fileToDataUrl(p.file)),
      );

      setUploadPhase('saving');

      if (isCreate) {
        const res = await api.admin.products.$post({
          json: {
            title: form.title,
            slug: uniqueSlug(form.slug || slugify(form.title)),
            brand: form.brand || '',
            description: form.description || '',
            tags: form.tags,
            media: { images: newImageUrls, videos: newVideoUrls },
            priceKobo,
            compareAtKobo,
            stockCount: Number(form.stock) || 0,
            collectionId: form.collectionId || null,
            isActive: true,
          },
        });
        if (!res.ok) throw new Error('Failed to create product');
      setUploadPhase('done');
      } else {
        const existingImages = form.images.filter((u) => u.startsWith('http'));
        const existingVideos = form.videos.filter((u) => u.startsWith('http'));

        const res = await api.admin.products[':id'].$patch({
          param: { id: editingProduct!.id },
          json: {
            title: form.title,
            slug: form.slug,
            brand: form.brand || '',
            description: form.description || '',
            tags: form.tags,
            media: {
              images: [...existingImages, ...newImageUrls],
              videos: [...existingVideos, ...newVideoUrls],
            },
            priceKobo,
            compareAtKobo,
            stockCount: Number(form.stock) || 0,
            collectionId: form.collectionId || null,
            isActive: form.isActive,
          },
        });
        if (!res.ok) throw new Error('Failed to update product');
        setUploadPhase('done');
      }

      if (manageDialogOpen && manageTab === 'products') {
        await refreshManageProducts();
        setManagePage(1);
        setManageStatus('active');
      } else {
        setPage(1);
        await load();
      }
      closeDrawer();
      setSuccess(drawerMode === 'create' ? 'Product created successfully.' : 'Product updated successfully.');
      setTimeout(() => setSuccess(null), 5000);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to save product');
    } finally {
      setSaving(false);
    }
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

  async function batchDelete() {
    setBatchDeleteResult(null);
    setBatchDialogOpen(true);
    setDeleting(true);
    try {
      const ids = Array.from(selectedIds);
      const res = await api.admin.products['batch-delete'].$post({ json: { ids } });
      if (!res.ok) throw new Error('Batch delete failed');
      const result = (await res.json()) as { id: string; success: boolean; error?: string }[];
      const succeeded = result.filter((r) => r.success).length;
      const failed = result.filter((r) => !r.success).length;
      setBatchDeleteResult({ succeeded, failed });
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Batch delete failed');
    } finally {
      setDeleting(false);
    }
  }

  const clearSelection = () => setSelectedIds(new Set());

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
  const discountPct = market > selling ? Math.round(((market - selling) / market) * 100) : 0;
  const markupPct = selling > market ? Math.round(((selling - market) / market) * 100) : 0;
  const stockCount = Number(form.stock) || 0;

  const managePageCount = Math.max(1, Math.ceil(manageTotal / managePageSize));
  const manageStart = Math.min((managePage - 1) * managePageSize + 1, manageTotal);
  const manageEnd = Math.min(managePage * managePageSize, manageTotal);

  const manageGoToPage = (next: number) => {
    const target = Math.min(Math.max(1, next), managePageCount);
    if (target !== managePage) setManagePage(target);
  };

  const manageToggleSelect = (id: string) => {
    setManageSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const manageToggleSelectAll = () => {
    const ids = manageProducts.map((p) => p.id);
    setManageSelected((prev) => {
      const allSelected = ids.length > 0 && ids.every((id) => prev.has(id));
      const next = new Set(prev);
      if (allSelected) ids.forEach((id) => next.delete(id));
      else ids.forEach((id) => next.add(id));
      return next;
    });
  };

  const manageClearSelection = () => setManageSelected(new Set());

  const refreshManageProducts = async (status: 'active' | 'deleted' | 'all' = manageStatus, q: string = manageSearch) => {
    const offsetVal = String((managePage - 1) * managePageSize);
    const res = await api.admin.products.$get({
      query: { limit: String(managePageSize), offset: offsetVal, status: status === 'deleted' ? 'deleted' : status === 'active' ? 'active' : undefined, q: q || undefined },
    });
    if (res.ok) {
      const data = (await res.json()) as ProductsResponse;
      setManageProducts(data.products);
      setManageTotal(data.total);
    }
  };

  const refreshManageList = async () => {
    if (manageTab === 'products') { await refreshManageProducts(); return; }
    const [bRes, cRes, tRes] = await Promise.all([api.admin.brands.$get(), api.admin.collections.$get(), api.admin.tags.$get()]);
    if (bRes.ok) setBrands((await bRes.json()) as BrandItem[]);
    if (cRes.ok) setCollections((await cRes.json()) as Collection[]);
    if (tRes.ok) setTags((await tRes.json()) as TagItem[]);
  };

  const manageBatchDelete = async () => {
    setManageBatchResult(null);
    setDeleting(true);
    try {
      const ids = Array.from(manageSelected);
      const res = await api.admin.products['batch-delete'].$post({ json: { ids } });
      if (!res.ok) throw new Error('Batch delete failed');
      const result = (await res.json()) as { id: string; success: boolean; error?: string }[];
      setManageBatchResult({ succeeded: result.filter((r) => r.success).length, failed: result.filter((r) => !r.success).length });
      setManageSelected(new Set());
      await refreshManageList();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Batch delete failed');
    } finally {
      setDeleting(false);
    }
  };

  const requestManageDelete = (id: string) => {
    const product = manageProducts.find((p) => p.id === id);
    if (product) setManageConfirm({ kind: 'delete', product });
  };

  const requestManageRestore = (id: string) => {
    const product = manageProducts.find((p) => p.id === id);
    if (product) setManageConfirm({ kind: 'restore', product });
  };

  const confirmManageAction = async () => {
    if (!manageConfirm) return;
    const { kind, product } = manageConfirm;
    setManageConfirm(null);
    setDeleting(true);
    try {
      if (kind === 'delete') {
        const res = await api.admin.products[':id'].$delete({ param: { id: product.id } });
        if (!res.ok) throw new Error('Failed to delete');
      } else {
        const res = await api.admin.products[':id'].restore.$patch({ param: { id: product.id } });
        if (!res.ok) throw new Error('Failed to restore');
      }
      setManageSelected((prev) => { const next = new Set(prev); next.delete(product.id); return next; });
      if (kind === 'restore') setManageStatus('active');
      await refreshManageList();
    } catch (e) {
      setError(e instanceof Error ? e.message : `Failed to ${kind} product`);
    } finally {
      setDeleting(false);
    }
  };

  const manageRename = async (kind: 'brand' | 'tag' | 'category', key: string, newName: string) => {
    const trimmed = newName.trim();
    if (!trimmed || trimmed === key) return;
    try {
      if (kind === 'brand') await api.admin.brands[':name'].$patch({ param: { name: key }, json: { newName: trimmed } });
      else if (kind === 'tag') await api.admin.tags[':name'].$patch({ param: { name: key }, json: { newName: trimmed } });
      else await api.admin.collections[':id'].$patch({ param: { id: key }, json: { name: trimmed } });
      setManageLoading(true);
      const [bRes, cRes, tRes] = await Promise.all([
        api.admin.brands.$get(),
        api.admin.collections.$get(),
        api.admin.tags.$get(),
      ]);
      if (bRes.ok) setBrands((await bRes.json()) as BrandItem[]);
      if (cRes.ok) setCollections((await cRes.json()) as Collection[]);
      if (tRes.ok) setTags((await tRes.json()) as TagItem[]);
      setManageLoading(false);
      setSuccess(`Renamed to "${trimmed}".`);
      setTimeout(() => setSuccess(null), 4000);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to rename');
    }
  };

  const manageDeleteEntity = async (kind: 'brand' | 'tag' | 'category', key: string, label: string) => {
    try {
      if (kind === 'brand') {
        await api.admin.brands[':name'].$delete({ param: { name: key } });
        const res = await api.admin.brands.$get();
        if (res.ok) setBrands((await res.json()) as BrandItem[]);
      } else if (kind === 'tag') {
        await api.admin.tags[':name'].$delete({ param: { name: key } });
        const res = await api.admin.tags.$get();
        if (res.ok) setTags((await res.json()) as TagItem[]);
      } else {
        await api.admin.collections[':id'].$delete({ param: { id: key } });
        const res = await api.admin.collections.$get();
        if (res.ok) setCollections((await res.json()) as Collection[]);
      }
      setSuccess(`Deleted ${label} "${key}".`);
      setTimeout(() => setSuccess(null), 4000);
    } catch (e) {
      setError(e instanceof Error ? e.message : `Failed to delete ${label}`);
    }
  };

  const manageToggleSelectEntity = (key: string) => {
    setManageSelected((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const manageToggleSelectAllEntity = (keys: string[]) => {
    setManageSelected((prev) => {
      const allSelected = keys.length > 0 && keys.every((k) => prev.has(k));
      const next = new Set(prev);
      if (allSelected) keys.forEach((k) => next.delete(k));
      else keys.forEach((k) => next.add(k));
      return next;
    });
  };

  const manageBatchDeleteEntity = async () => {
    const keys = Array.from(manageSelected);
    const results: { key: string; success: boolean }[] = [];
    for (const key of keys) {
      try {
        if (manageTab === 'brands') {
          await api.admin.brands[':name'].$delete({ param: { name: key } });
        } else if (manageTab === 'tags') {
          await api.admin.tags[':name'].$delete({ param: { name: key } });
          setTags((prev) => prev.filter((t) => t.name !== key));
          setCreatedTags((prev) => prev.filter((t) => t !== key));
        } else {
          await api.admin.collections[':id'].$delete({ param: { id: key } });
        }
        results.push({ key, success: true });
      } catch { results.push({ key, success: false }); }
    }
    setManageSelected(new Set());
    const succeeded = results.filter((r) => r.success).length;
    const failed = results.length - succeeded;
    if (manageTab === 'brands') {
      const res = await api.admin.brands.$get();
      if (res.ok) setBrands((await res.json()) as BrandItem[]);
    } else if (manageTab === 'tags') {
      const res = await api.admin.tags.$get();
      if (res.ok) setTags((await res.json()) as TagItem[]);
    } else {
      const res = await api.admin.collections.$get();
      if (res.ok) setCollections((await res.json()) as Collection[]);
    }
    setManageBatchResult({ succeeded, failed });
    setTimeout(() => setManageBatchResult(null), 4000);
  };

  const renderEntityTab = ({
    title,
    items,
    addLabel,
    onAdd,
    onRename,
    onDelete,
    onBatchDelete,
  }: {
    title: string;
    items: { key: string; name: string; count: number }[];
    addLabel: string;
    onAdd: (name: string) => Promise<void>;
    onRename: (item: { key: string; name: string; count: number }) => void;
    onDelete: (item: { key: string; name: string; count: number }) => Promise<void>;
    onBatchDelete: (keys: string[]) => Promise<{ succeeded: number; failed: number }>;
  }) => {
    const filtered = items.filter((i) => i.name.toLowerCase().includes(manageSearch.toLowerCase()));
    const total = filtered.length;
    const pageCount = Math.max(1, Math.ceil(total / managePageSize));
    const page = Math.min(Math.max(1, managePage), pageCount);
    const paginated = filtered.slice((page - 1) * managePageSize, page * managePageSize);
    const start = total === 0 ? 0 : (page - 1) * managePageSize + 1;
    const end = Math.min(page * managePageSize, total);

    const goPage = (n: number) => { const t = Math.min(Math.max(1, n), pageCount); if (t !== page) setManagePage(t); };

    const selectedKeys = paginated.map((i) => i.key);
    const allSelected = selectedKeys.length > 0 && selectedKeys.every((k) => manageSelected.has(k));

    return (
      <div className="space-y-3">
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">{title}</p>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div className="relative flex-1 min-w-0">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={manageSearch}
              onChange={(e) => { setManageSearch(e.target.value); setManagePage(1); }}
              placeholder={`Search ${title.toLowerCase()}…`}
              className="h-10 w-full rounded-xl border border-[#e5e7eb] pl-9 pr-3 text-sm focus:border-[#e5b93b] focus:outline-none"
            />
          </div>
            <button
            onClick={async () => {
              const n = window.prompt(`New ${title.toLowerCase()} name:`);
              if (!n) return;
              try {
                await onAdd(n);
                setSuccess(`${title} added.`);
                setTimeout(() => setSuccess(null), 4000);
              } catch (e) { setError(e instanceof Error ? e.message : `Failed to add ${title.toLowerCase()}`); }
            }}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-[#e5e7eb] bg-white text-sm font-semibold text-[#0b1320] transition-colors hover:bg-[#f3f4f6] px-4"
          >
            <Plus className="h-4 w-4" /> {addLabel}
          </button>
        </div>

        {manageBatchResult && (
          <div className="flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
            <span>{manageBatchResult.succeeded} deleted, {manageBatchResult.failed} failed.</span>
            <button onClick={() => setManageBatchResult(null)} className="ml-auto font-bold text-emerald-700 hover:underline">Dismiss</button>
          </div>
        )}

        {manageSelected.size > 0 && (
          <div className="flex flex-wrap items-center gap-3 rounded-xl bg-[#0b1320] px-4 py-2 text-white text-sm">
            <span className="font-bold">{manageSelected.size} selected</span>
            <button onClick={() => void onBatchDelete(Array.from(manageSelected))} className="text-xs font-bold text-[#e5b93b] hover:underline">Delete selected</button>
            <button onClick={manageClearSelection} className="text-xs font-bold text-slate-300 hover:underline ml-auto">Clear</button>
          </div>
        )}

        {total === 0 ? (
          <p className="text-sm text-slate-400 text-center py-4">No {title.toLowerCase()} found.</p>
        ) : (
          <>
            <div className="rounded-xl border border-[#e5e7eb] bg-white shadow-sm">
              <table className="w-full table-fixed text-left text-sm">
                <thead>
                  <tr className="border-b border-[#e5e7eb] bg-[#f8fafc]">
                    <th className="w-10 p-3 font-semibold text-slate-600">
                      <input
                        type="checkbox"
                        checked={allSelected}
                        onChange={() => manageToggleSelectAllEntity(selectedKeys)}
                        className="h-4 w-4 rounded border-[#e5e7eb] text-[#e5b93b] focus:ring-[#e5b93b]"
                      />
                    </th>
                    <th className="p-3 font-semibold text-slate-600">{title}</th>
                    <th className="w-32 p-3 font-semibold text-slate-600">Products</th>
                    <th className="w-[150px] p-3 text-right font-semibold text-slate-600">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e5e7eb]">
                  {paginated.map((item) => (
                    <tr key={item.key} className="hover:bg-[#f8fafc]">
                      <td className="p-3">
                        <input
                          type="checkbox"
                          checked={manageSelected.has(item.key)}
                          onChange={() => manageToggleSelectEntity(item.key)}
                          className="h-4 w-4 rounded border-[#e5e7eb] text-[#e5b93b] focus:ring-[#e5b93b]"
                        />
                      </td>
                      <td className="p-3 font-semibold text-[#0b1320] truncate">{item.name}</td>
                      <td className="p-3 text-slate-500">{item.count}</td>
                      <td className="p-3 text-right">
                        <button
                          onClick={() => onRename(item)}
                          className="text-xs text-[#b47d11] hover:underline mr-3"
                        >
                          Edit
                        </button>
                        <button
                          onClick={async () => {
                            try {
                              await onDelete(item);
                              setSuccess(`${item.name} deleted.`);
                              setTimeout(() => setSuccess(null), 4000);
                            } catch (e) { setError(e instanceof Error ? e.message : `Failed to delete ${item.name}`); }
                          }}
                          className="text-xs text-red-600 hover:underline"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs">
              <div className="text-slate-500">
                Showing <span className="font-bold text-[#0b1320]">{start}</span>–<span className="font-bold text-[#0b1320]">{end}</span> of <span className="font-bold text-[#0b1320]">{total}</span>
              </div>
              <div className="flex items-center gap-2">
                <button onClick={() => goPage(page - 1)} disabled={page === 1} className="h-8 px-2.5 rounded-lg border border-[#e5e7eb] text-[#0b1320] disabled:opacity-40 disabled:cursor-not-allowed">Previous</button>
                {[1, pageCount].flatMap((n, i, arr) => {
                  const show = n >= 1 && n <= pageCount && (i === 0 || n !== arr[0]);
                  if (!show) return null;
                  return <button key={n} onClick={() => goPage(n)} className={`h-8 w-8 rounded-lg text-[#0b1320] ${page === n ? 'bg-[#0b1320] text-white' : 'border border-[#e5e7eb] hover:bg-[#f8fafc]'}`}>{n}</button>;
                })}
                {page > 2 && page < pageCount - 1 && <button key="cur" onClick={() => goPage(page)} className="h-8 w-8 rounded-lg bg-[#0b1320] text-white">{page}</button>}
                {pageCount > 2 && page < pageCount - 1 && <span className="text-slate-400">…</span>}
                <button onClick={() => goPage(page + 1)} disabled={page === pageCount} className="h-8 px-2.5 rounded-lg border border-[#e5e7eb] text-[#0b1320] disabled:opacity-40 disabled:cursor-not-allowed">Next</button>
              </div>
            </div>
          </>
        )}
      </div>
    );
  };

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
            onClick={() => { setManageTab('products'); setManageDialogOpen(true); }}
            className="h-10 px-4 rounded-xl border border-[#e5e7eb] bg-white text-[#0b1320] text-sm font-semibold flex items-center gap-2 hover:bg-[#f3f4f6] hover:border-[#cbd5e1] transition-colors focus:outline-none focus:ring-2 focus:ring-[#e5b93b]"
          >
            <Tag className="h-4 w-4" /> Manage
          </button>
        </div>

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 mb-6">
            {error}
          </div>
        )}

        {success && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700 mb-6 flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4" />
            {success}
          </div>
        )}

        {/* Tabs */}
        <div className="flex border-b border-[#e5e7eb] mb-6">
          <button
            onClick={() => { setMainTab('added'); setPage(1); }}
            className={`px-4 py-2 text-sm font-bold transition-colors ${mainTab === 'added' ? 'text-[#b47d11] border-b-2 border-[#e5b93b]' : 'text-slate-500 hover:text-[#0b1320]'}`}
          >
            Recently Added
          </button>
          <button
            onClick={() => { setMainTab('deleted'); setPage(1); }}
            className={`px-4 py-2 text-sm font-bold transition-colors ${mainTab === 'deleted' ? 'text-[#b47d11] border-b-2 border-[#e5b93b]' : 'text-slate-500 hover:text-[#0b1320]'}`}
          >
            Recently Deleted
          </button>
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
                          {p.compareAtKobo && p.compareAtKobo > 0 && (
                            <>
                              <span className="text-xs line-through text-slate-400">{naira(p.compareAtKobo)}</span>
                              {(() => {
                                const pct = Math.round(((p.priceKobo - p.compareAtKobo) / p.compareAtKobo) * 100);
                                if (pct === 0) return null;
                                return (
                                  <span className={`text-[10px] font-bold ml-1 ${pct < 0 ? 'text-red-600' : 'text-emerald-600'}`}>{pct > 0 ? '+' : ''}{pct}%</span>
                                );
                              })()}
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
                      <th className="p-4 font-semibold text-slate-600">Date</th>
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
                        <tr key={p.id} className="border-b border-[#e5e7eb] hover:bg-[#f8fafc]">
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
                              </div>
                            </div>
                          </td>
                          <td className="p-4 text-sm text-slate-600">{collectionName}</td>
                          <td className="p-4 font-bold text-[#0b1320]">{naira(p.priceKobo)}</td>
                          <td className={`p-4 font-bold ${stockClass}`}>{stockLabel}</td>
                          <td className="p-4 text-xs text-slate-500">
                            {mainTab === 'deleted' ? new Date(p.deletedAt ?? 0).toLocaleDateString() : new Date(p.createdAt ?? 0).toLocaleDateString()}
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
              <p className="text-sm text-slate-600 mb-6">
                Are you sure you want to delete <strong>{products.find((p) => p.id === deleteId)?.title ?? 'this product'}</strong>? This cannot be undone. Related orders will keep their history.
              </p>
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
        {drawerOpen && createPortal(
          <>
            <div className="fixed inset-0 z-[90] bg-black/50 backdrop-blur-sm" onClick={closeDrawer} />
            <div className="fixed inset-0 z-[100] bg-white shadow-2xl flex flex-col lg:left-auto lg:inset-y-0 lg:right-0 lg:w-[640px] lg:h-full" role="dialog" aria-modal="true" aria-label={drawerMode === 'create' ? 'Create product' : 'Edit product'} onClick={(e) => e.stopPropagation()}>
              <div className="p-5 border-b border-[#e5e7eb] flex items-center justify-between shrink-0">
                <h2 className="font-bold text-[#0b1320]">{drawerMode === 'create' ? 'Create Product' : 'Edit Product'}</h2>
                <button onClick={closeDrawer} className="text-slate-400 hover:text-[#0b1320] shrink-0"><X className="h-5 w-5" /></button>
              </div>
              <div className="flex-1 overflow-y-auto p-5">
                {error && (
                  <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>
                )}
                <form id="product-form" onSubmit={submit} className="flex-1 flex flex-col min-h-0 space-y-6">
                  <div className="space-y-5">
                    {/* Basic Info */}
                    <div className="space-y-4">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Basic Info</h3>
                      <div className="space-y-2">
                        <label className="text-xs font-bold text-[#0b1320]">Product Name <span className="text-red-500">*</span></label>
                        <input
                          value={form.title}
                          onChange={(e) => {
                            const v = e.target.value;
                            clearFieldError('title');
                            setForm((prev) => {
                              const next = { ...prev, title: v };
                              if (drawerMode === 'create') next.slug = uniqueSlug(slugify(v));
                              return next;
                            });
                          }}
                          className={`w-full rounded-xl border px-3 py-2 text-sm focus:border-[#e5b93b] focus:outline-none ${fieldErrors.title ? 'border-red-500' : 'border-[#e5e7eb]'}`}
                        />
                        {fieldErrors.title && <p className="text-[10px] text-red-600">{fieldErrors.title}</p>}
                      </div>
                      <div className="space-y-2">
                        <label className="text-xs font-bold text-[#0b1320]">Brand</label>
                        <Combobox
                          options={allBrands.map((b) => ({ value: b, label: b }))}
                          value={form.brand}
                          onChange={(v) => { clearFieldError('brand'); setForm({ ...form, brand: v }); }}
                          onAdd={addBrand}
                          placeholder="Select or add a brand…"
                          addLabel={(q) => `+ Add new brand '${q}'`}
                        />
                        {fieldErrors.brand && <p className="text-[10px] text-red-600">{fieldErrors.brand}</p>}
                      </div>
                      <div className="space-y-2">
                        <label className="text-xs font-bold text-[#0b1320]">Description</label>
                        <textarea
                          value={form.description}
                          onChange={(e) => { clearFieldError('description'); setForm({ ...form, description: e.target.value }); }}
                          rows={3}
                          className="w-full rounded-xl border border-[#e5e7eb] px-3 py-2 text-sm focus:border-[#e5b93b] focus:outline-none"
                        />
                        {fieldErrors.description && <p className="text-[10px] text-red-600">{fieldErrors.description}</p>}
                      </div>
                      <div className="space-y-2">
                        <label className="text-xs font-bold text-[#0b1320]">URL Slug</label>
                        <div className="relative">
                          <input
                            value={form.slug}
                            readOnly
                            className="w-full rounded-xl border border-[#e5e7eb] pr-28 pl-3 py-2 text-sm bg-[#f8fafc] text-slate-500 focus:border-transparent focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => copyText(productUrl(form.slug))}
                            disabled={!form.slug}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#0b1320] disabled:opacity-30"
                          >
                            <Copy className="h-4 w-4" />
                          </button>
                        </div>
                        <p className="text-[10px] text-slate-400">
                          {drawerMode === 'create' ? 'Auto-generated from the product name.' : 'Locked on existing products.'}
                        </p>
                      </div>
                      <div className="space-y-2">
                        <label className="text-xs font-bold text-[#0b1320]">Category</label>
                        <Combobox
                          options={collectionOptions}
                          value={form.collectionId}
                          onChange={(v) => { clearFieldError('collectionId'); setForm({ ...form, collectionId: v }); }}
                          onAdd={addCategory}
                          placeholder="Select or create a category…"
                          addLabel={(q) => `+ Create new category '${q}'`}
                        />
                        {fieldErrors.collectionId && <p className="text-[10px] text-red-600">{fieldErrors.collectionId}</p>}
                      </div>
                      <div className="space-y-2">
                        <label className="text-xs font-bold text-[#0b1320]">Tags</label>
                        <div className="flex flex-wrap items-center gap-2">
                          {PRESET_TAGS.map((tag) => (
                            <button
                              key={tag}
                              type="button"
                              onClick={() => toggleTag(tag)}
                              className={`px-2.5 py-1 rounded-full text-[10px] font-bold border transition-colors ${form.tags.includes(tag) ? 'bg-[#0b1320] text-[#e5b93b] border-[#0b1320]' : 'bg-white text-slate-600 border-[#e5e7eb] hover:border-[#e5b93b]'}`}
                            >
                              {tag}
                            </button>
                          ))}
                        </div>
                        <p className="text-[10px] text-slate-400 mt-1">Select all that apply: Hot, New, Exclusive, Limited</p>
                        {fieldErrors.tags && <p className="text-[10px] text-red-600">{fieldErrors.tags}</p>}
                      </div>
                    </div>

                    {/* Media */}
                    <div className="space-y-4">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Media</h3>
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
                        onChange={handleFileInput}
                      />
                      {(form.images.length + form.videos.length) === 0 ? (
                        <p className="text-xs text-slate-400">No media yet.</p>
                      ) : (
                        <div className="grid grid-cols-3 md:grid-cols-4 gap-2">
                          {mediaItems.map((item) => {
                            return (
                              <div
                                key={`${item.kind}-${item.i}`}
                                className="relative group rounded-xl border border-[#e5e7eb] bg-[#f8fafc] p-2 overflow-hidden cursor-pointer"
                              >
                                {item.kind === 'image' ? (
                                  <>
                                    <img
                                      src={item.url}
                                      alt=""
                                      className="w-full h-20 rounded-lg object-cover"
                                      onError={(e) => { (e.target as HTMLImageElement).src = 'https://via.placeholder.com/200x200?text=IMG'; }}
                                    />
                                    {form.coverIndex === item.i && <span className="absolute top-1 left-1 rounded-full bg-emerald-500 px-1 py-0.5 text-[9px] text-white font-bold">Cover</span>}
                                  </>
                                ) : (
                                  <>
                                    <video
                                      src={item.url}
                                      preload="metadata"
                                      className="w-full h-20 rounded-lg object-cover bg-black"
                                      muted
                                      playsInline
                                    />
                                    <span className="absolute top-1 left-1 rounded-full bg-[#0b1320] px-1.5 py-0.5 text-[9px] text-white font-bold">VIDEO</span>
                                    <button type="button" className="absolute top-2 right-2 bg-[#0b1320]/90 p-1.5 rounded-full text-white"><Play className="h-3 w-3" /></button>
                                  </>
                                )}
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    if (item.kind === 'image') removeImage(item.url);
                                    else removeVideo(item.url);
                                  }}
                                  className="absolute -top-1 -right-1 rounded-full bg-red-500/90 p-1 text-white opacity-0 group-hover:opacity-100 transition-opacity"
                                  aria-label="Remove"
                                >
                                  <X className="h-3 w-3" />
                                </button>
                                <div className="absolute bottom-1 left-1 -right-1 flex items-center justify-between gap-1 px-1">
                                  {item.kind === 'image' && (
                                    <>
                                      <button
                                        type="button"
                                        onClick={(e) => { e.stopPropagation(); moveImage(item.i, Math.max(0, item.i - 1)); }}
                                        disabled={item.i === 0}
                                        className="px-1 py-0.5 rounded text-[9px] text-slate-400 hover:text-[#0b1320] disabled:opacity-30 disabled:pointer-events-none border border-transparent hover:border-slate-300 hover:bg-slate-100"
                                      >
                                        ↑
                                      </button>
                                      <button
                                        type="button"
                                        onClick={(e) => { e.stopPropagation(); setCover(item.i); }}
                                        className={`px-1 py-0.5 rounded text-[9px] ${form.coverIndex === item.i ? 'bg-[#0b1320] text-white' : 'text-slate-400 hover:bg-slate-200'}`}
                                        aria-label={form.coverIndex === item.i ? 'Cover image' : 'Set as cover'}
                                      >
                                        {form.coverIndex === item.i ? <RotateCcw className="h-3 w-3 fill-white" /> : <ImageIcon className="h-3 w-3" />}
                                      </button>
                                      <button
                                        type="button"
                                        onClick={(e) => { e.stopPropagation(); moveImage(item.i, Math.min(form.images.length - 1, item.i + 1)); }}
                                        disabled={item.i === form.images.length - 1}
                                        className="px-1 py-0.5 rounded text-[9px] text-slate-400 hover:text-[#0b1320] disabled:opacity-30 disabled:pointer-events-none border border-transparent hover:border-slate-300 hover:bg-slate-100"
                                      >
                                        ↓
                                      </button>
                                    </>
                                  )}
                                  {item.kind === 'video' && (
                                    <>
                                      <button
                                        type="button"
                                        onClick={(e) => { e.stopPropagation(); moveVideo(item.i, Math.max(0, item.i - 1)); }}
                                        disabled={item.i === 0}
                                        className="px-1 py-0.5 rounded text-[9px] text-slate-400 hover:text-[#0b1320] disabled:opacity-30 disabled:pointer-events-none border border-transparent hover:border-slate-300 hover:bg-slate-100"
                                      >
                                        ↑
                                      </button>
                                      <button
                                        type="button"
                                        onClick={(e) => { e.stopPropagation(); moveVideo(item.i, Math.min(form.videos.length - 1, item.i + 1)); }}
                                        disabled={item.i === form.videos.length - 1}
                                        className="px-1 py-0.5 rounded text-[9px] text-slate-400 hover:text-[#0b1320] disabled:opacity-30 disabled:pointer-events-none border border-transparent hover:border-slate-300 hover:bg-slate-100"
                                      >
                                        ↓
                                      </button>
                                    </>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                      {fieldErrors.media && <p className="text-[10px] text-red-600">{fieldErrors.media}</p>}
                    </div>

                    {/* Pricing & Stock */}
                    <div className="space-y-4">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Pricing & Stock</h3>
                      <div className="space-y-2">
                        <label className="text-xs font-bold text-[#0b1320]">Selling Price (₦) <span className="text-red-500">*</span></label>
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={form.price}
                          onChange={(e) => {
                            clearFieldError('price');
                            setForm({ ...form, price: e.target.value });
                          }}
                          className={`w-full rounded-xl border px-3 py-2 text-sm focus:border-[#e5b93b] focus:outline-none ${fieldErrors.price ? 'border-red-500' : 'border-[#e5e7eb]'}`}
                        />
                        {fieldErrors.price && <p className="text-[10px] text-red-600">{fieldErrors.price}</p>}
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
                      </div>
                      {market > 0 && selling > 0 && (
                        <div className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold">
                          {selling < market ? (
                            <span className="bg-emerald-50 text-emerald-700">-{discountPct}% OFF</span>
                          ) : selling > market ? (
                            <span className="bg-amber-50 text-amber-700">+{markupPct}%</span>
                          ) : (
                            <span className="bg-slate-100 text-slate-600">0%</span>
                          )}
                        </div>
                      )}
                      <div className="space-y-2">
                        <label className="text-xs font-bold text-[#0b1320]">Stock Quantity</label>
                        <input
                          type="number"
                          min="0"
                          value={form.stock}
                          onChange={(e) => setForm({ ...form, stock: e.target.value })}
                          className="w-full rounded-xl border border-[#e5e7eb] px-3 py-2 text-sm focus:border-[#e5b93b] focus:outline-none"
                        />
                        {fieldErrors.stock && <p className="text-[10px] text-red-600">{fieldErrors.stock}</p>}
                        <p className={`mt-1 text-[10px] font-medium ${stockCount === 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                          {stockCount === 0 ? 'Out of stock' : 'In stock'}
                        </p>
                      </div>
                    </div>
                  </div>
                </form>
              </div>
              <div className="mt-6 pt-4 border-t border-[#e5e7eb] flex items-center justify-between gap-3 shrink-0 sticky bottom-0 px-5 py-4 bg-white z-10">
                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={closeDrawer}
                    className="px-4 py-2 rounded-xl border border-[#e5e7eb] text-sm font-bold text-slate-600 hover:bg-[#f8fafc]"
                  >
                    Cancel
                  </button>
                  {saving && uploadPhase !== 'idle' && (
                    <div className="mb-3 min-w-0">
                      <div className="flex justify-between text-[10px] font-bold text-slate-500 mb-1">
                        <span>{uploadPhase === 'converting' ? 'Preparing media…' : uploadPhase === 'saving' ? 'Saving product…' : 'Done'}</span>
                        <span className="text-xs">{uploadPhase === 'done' ? '✓' : ''}</span>
                      </div>
                      <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                        <div className="h-full bg-[#e5b93b] rounded-full transition-all duration-300" style={{ width: uploadPhase === 'converting' ? '50%' : uploadPhase === 'saving' ? '80%' : '100%' }} />
                      </div>
                    </div>
                  )}
                  <button
                    disabled={saving}
                    type="submit"
                    form="product-form"
                    className="px-6 py-2 rounded-xl bg-[#e5b93b] text-[#0b1320] text-sm font-bold hover:bg-[#d4a72c] disabled:opacity-50"
                  >
                    {saving ? (drawerMode === 'create' ? 'Creating…' : 'Saving…') : drawerMode === 'create' ? 'Create Product' : 'Save Changes'}
                  </button>
                </div>
              </div>
            </div>
          </>, document.body)}
        {/* Batch delete dialog */}
        {batchDialogOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm" onClick={() => { setBatchDialogOpen(false); setBatchDeleteResult(null); }}>
            <div className="bg-white rounded-2xl p-6 shadow-xl max-w-sm w-full" onClick={(e) => e.stopPropagation()}>
              <h3 className="font-bold text-[#0b1320] mb-2">Delete Selected Products?</h3>
              {batchDeleteResult ? (
                <div className="space-y-4">
                  <p className="text-sm text-slate-600">
                    {batchDeleteResult.succeeded} succeeded, {batchDeleteResult.failed} failed.
                  </p>
                  <button
                    onClick={() => { setBatchDialogOpen(false); setBatchDeleteResult(null); clearSelection(); }}
                    className="w-full py-2 rounded-xl bg-[#e5b93b] text-[#0b1320] text-sm font-bold hover:bg-[#d4a72c]"
                  >
                    Done
                  </button>
                </div>
              ) : (
                <>
                  <p className="text-sm text-slate-600 mb-6">
                    Are you sure you want to delete {selectedIds.size} product{selectedIds.size > 1 ? 's' : ''}?
                  </p>
                  <div className="flex gap-3">
                    <button onClick={() => setBatchDialogOpen(false)} className="flex-1 py-2 rounded-xl border border-[#e5e7eb] text-sm font-bold text-slate-600 hover:bg-[#f8fafc]">Cancel</button>
                    <button
                      onClick={batchDelete}
                      disabled={deleting}
                      className="flex-1 py-2 rounded-xl bg-[#e5b93b] text-[#0b1320] text-sm font-bold hover:bg-[#d4a72c] disabled:opacity-50"
                    >
                      {deleting ? 'Deleting…' : 'Delete'}
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        )}

{/* Manage batch delete dialog */}
        {manageBatchDialog && createPortal(
          <div className="fixed inset-0 z-[75] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm" onClick={() => { setManageBatchDialog(false); setManageBatchResult(null); }}>
            <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl" role="dialog" aria-modal="true" aria-label="Delete selected products" onClick={(e) => e.stopPropagation()}>
              <h3 className="font-bold text-[#0b1320] mb-2">Delete Selected Products?</h3>
              {manageBatchResult ? (
                <div className="space-y-4">
                  <p className="text-sm text-slate-600">{manageBatchResult.succeeded} succeeded, {manageBatchResult.failed} failed.</p>
                  <button onClick={() => { setManageBatchDialog(false); setManageBatchResult(null); manageClearSelection(); }} className="w-full py-2 rounded-xl bg-[#e5b93b] text-[#0b1320] text-sm font-bold hover:bg-[#d4a72c]">Done</button>
                </div>
              ) : (
                <>
                  <p className="text-sm text-slate-600 mb-6">Are you sure you want to delete {manageSelected.size} product{manageSelected.size > 1 ? 's' : ''}?</p>
                  <div className="flex gap-3">
                    <button onClick={() => setManageBatchDialog(false)} className="flex-1 py-2 rounded-xl border border-[#e5e7eb] text-sm font-bold text-slate-600 hover:bg-[#f8fafc]">Cancel</button>
                    <button onClick={manageBatchDelete} disabled={deleting} className="flex-1 py-2 rounded-xl bg-[#e5b93b] text-[#0b1320] text-sm font-bold hover:bg-[#d4a72c] disabled:opacity-50">{deleting ? 'Deleting…' : 'Delete'}</button>
                  </div>
                </>
              )}
            </div>
          </div>, document.body)}

        {/* Manage dialog */}
        {manageDialogOpen && createPortal(
          <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/60 p-0 backdrop-blur-sm" onClick={closeManage}>
            <div className="flex h-full w-full max-w-none flex-col overflow-hidden bg-white shadow-2xl lg:h-[90vh] lg:max-h-[90vh] lg:w-[min(1200px,95vw)] lg:max-w-[min(1200px,95vw)] lg:rounded-2xl" role="dialog" aria-modal="true" aria-label="Manage" onClick={(e) => e.stopPropagation()}>
              <div className="flex shrink-0 items-center justify-between border-b border-[#e5e7eb] px-4 py-2.5 sm:px-5">
                <h3 className="text-base font-bold text-[#0b1320] sm:text-lg">Manage</h3>
                <button onClick={closeManage} aria-label="Close Manage" className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-400 hover:text-[#0b1320]"><X className="h-5 w-5" /></button>
              </div>
              <div className="flex shrink-0 border-b border-[#e5e7eb]">
                {(['products', 'brands', 'categories', 'tags'] as const).map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setManageTab(tab)}
                    className={`flex flex-1 flex-col items-center justify-center gap-0.5 px-1 py-2 text-[11px] font-bold transition-colors sm:py-3 sm:text-sm ${manageTab === tab ? 'text-[#b47d11] border-b-2 border-[#e5b93b]' : 'text-slate-500 hover:text-[#0b1320]'}`}
                  >
                    <span className="truncate">{tab === 'categories' ? 'Categories' : tab.charAt(0).toUpperCase() + tab.slice(1)}</span>
                    <span className="text-[10px] text-slate-400">
                      ({tab === 'products' ? stats.all : tab === 'brands' ? brands.length : tab === 'categories' ? collections.length : tags.length})
                    </span>
                  </button>
                ))}
              </div>
              <div className="flex-1 min-h-0 overflow-y-auto p-3 sm:p-5 pb-12">
                {manageLoading ? (
                  <div className="flex items-center justify-center py-10"><Spinner /></div>
                ) : (
                  <div className="space-y-3">
                    {manageTab === 'products' && (
                      <div className="space-y-3">
                        <div className="flex flex-col gap-2 lg:flex-row lg:items-center">
                          <div className="relative flex-1">
                            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                            <input
                              value={manageSearch}
                              onChange={(e) => { setManageSearch(e.target.value); setManagePage(1); }}
                              placeholder="Search products…"
                              className="h-10 w-full rounded-xl border border-[#e5e7eb] pl-9 pr-3 text-sm focus:border-[#e5b93b] focus:outline-none"
                            />
                          </div>
                          <select
                            value={manageStatus}
                            onChange={(e) => { setManageStatus(e.target.value as 'active' | 'deleted' | 'all'); setManagePage(1); }}
                            className="h-10 w-full rounded-xl border border-[#e5e7eb] bg-white px-3 text-sm focus:border-[#e5b93b] focus:outline-none lg:w-auto"
                          >
                            <option value="active">Active</option>
                            <option value="deleted">Recently Deleted</option>
                            <option value="all">All</option>
                          </select>
                          <select
                            value={manageSort}
                            onChange={(e) => setManageSort(e.target.value as typeof manageSort)}
                            className="h-10 w-full rounded-xl border border-[#e5e7eb] bg-white px-3 text-sm focus:border-[#e5b93b] focus:outline-none lg:w-auto"
                          >
                            <option value="newest">Newest</option>
                            <option value="oldest">Oldest</option>
                            <option value="priceAsc">Price: Low to High</option>
                            <option value="priceDesc">Price: High to Low</option>
                          </select>
                          <button
                            onClick={openCreate}
                            className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-[#e5e7eb] bg-white text-sm font-semibold text-[#0b1320] transition-colors hover:bg-[#f3f4f6] lg:w-auto lg:px-4"
                          >
                            <Plus className="h-4 w-4" /> Add Product
                          </button>
                        </div>

                        {manageBatchResult && (
                          <div className="flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
                            <span>{manageBatchResult.succeeded} deleted, {manageBatchResult.failed} failed.</span>
                            <button onClick={() => setManageBatchResult(null)} className="ml-auto font-bold text-emerald-700 hover:underline">Dismiss</button>
                          </div>
                        )}

                        {manageSelected.size > 0 && (
                          <div className="flex flex-wrap items-center gap-3 rounded-xl bg-[#0b1320] px-4 py-2 text-white text-sm">
                            <span className="font-bold">{manageSelected.size} selected</span>
                            <button onClick={() => setManageBatchDialog(true)} className="text-xs font-bold text-[#e5b93b] hover:underline">Delete selected</button>
                            <button onClick={manageClearSelection} className="text-xs font-bold text-slate-300 hover:underline ml-auto">Clear</button>
                          </div>
                        )}

                        {manageProducts.length === 0 ? (
                          <div className="rounded-xl border border-[#e5e7eb] bg-white p-10 text-center text-sm text-slate-400">No products found.</div>
                        ) : (
                          <>
                            <div className="hidden overflow-hidden rounded-xl border border-[#e5e7eb] bg-white shadow-sm md:block">
                              <table className="w-full table-fixed text-left text-sm">
                                <thead>
                                  <tr className="border-b border-[#e5e7eb] bg-[#f8fafc]">
                                    <th className="w-10 p-3 font-semibold text-slate-600">
                                      <input
                                        type="checkbox"
                                        checked={manageProducts.length > 0 && manageProducts.every((p) => manageSelected.has(p.id))}
                                        onChange={manageToggleSelectAll}
                                        className="h-4 w-4 rounded border-[#e5e7eb] text-[#e5b93b] focus:ring-[#e5b93b]"
                                      />
                                    </th>
                                    <th className="p-3 font-semibold text-slate-600">Product</th>
                                    <th className="hidden p-3 font-semibold text-slate-600 lg:w-36 lg:table-cell">Brand</th>
                                    <th className="hidden p-3 font-semibold text-slate-600 lg:w-36 lg:table-cell">Category</th>
                                    <th className="w-28 p-3 font-semibold text-slate-600">Price</th>
                                    <th className="w-28 p-3 font-semibold text-slate-600">Stock</th>
                                    <th className="w-24 p-3 font-semibold text-slate-600">Status</th>
                                    <th className="hidden p-3 font-semibold text-slate-600 2xl:w-28 2xl:table-cell">Date</th>
                                    <th className="w-[140px] p-3 text-right font-semibold text-slate-600">Actions</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-[#e5e7eb]">
                                  {manageProducts.map((p) => {
                                    const cover = p.media.images[0];
                                    const collectionName = collectionNameFor(p.collectionId);
                                    const isDeleted = !!p.deletedAt;
                                    const stockLabel = p.stockCount === 0 ? 'Out of stock' : p.stockCount <= 5 ? `Low (${p.stockCount})` : `${p.stockCount}`;
                                    return (
                                      <tr key={p.id} data-testid="manage-product-row" className="hover:bg-[#f8fafc]">
                                        <td className="p-3">
                                          <input
                                            type="checkbox"
                                            checked={manageSelected.has(p.id)}
                                            onChange={() => manageToggleSelect(p.id)}
                                            className="h-4 w-4 rounded border-[#e5e7eb] text-[#e5b93b] focus:ring-[#e5b93b]"
                                          />
                                        </td>
                                        <td className="p-3">
                                          <div className="flex items-center gap-3">
                                            {cover ? (
                                              <img src={cover} alt={p.title} className="h-10 w-10 shrink-0 rounded-lg border border-[#e5e7eb] object-cover bg-slate-100" onError={(e) => { (e.target as HTMLImageElement).src = 'https://via.placeholder.com/80x80?text=IMG'; }} />
                                            ) : (
                                              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#e5e7eb] bg-slate-100"><ImageIcon className="h-4 w-4 text-slate-400" /></div>
                                            )}
                                            <div className="min-w-0 flex-1">
                                              <p className="truncate font-semibold text-[#0b1320]">{p.title}</p>
                                              <p className="mt-0.5 truncate text-xs text-slate-500 lg:hidden">
                                                {[p.brand, collectionName].filter(Boolean).join(' · ')}
                                              </p>
                                              <p className="hidden truncate text-xs text-slate-500 lg:block">{p.slug}</p>
                                            </div>
                                          </div>
                                        </td>
                                        <td className="hidden p-3 text-sm text-slate-600 lg:table-cell">{p.brand || '—'}</td>
                                        <td className="hidden p-3 text-sm text-slate-600 lg:table-cell">{collectionName}</td>
                                        <td className="p-3 font-bold whitespace-nowrap text-[#0b1320]">{naira(p.priceKobo)}</td>
                                        <td className={`p-3 font-bold whitespace-nowrap ${p.stockCount === 0 ? 'text-rose-600' : p.stockCount <= 5 ? 'text-amber-600' : 'text-emerald-600'}`}>{stockLabel}</td>
                                        <td className="p-3">
                                          <span className={`inline-flex whitespace-nowrap rounded-full border px-2 py-1 text-[10px] font-bold ${isDeleted ? 'bg-slate-100 text-slate-600 border-[#e5e7eb]' : p.isActive ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-slate-100 text-slate-600 border-[#e5e7eb]'}`}>
                                            {isDeleted ? 'Deleted' : p.isActive ? 'Active' : 'Inactive'}
                                          </span>
                                        </td>
                                        <td className="hidden p-3 text-xs text-slate-500 2xl:table-cell">
                                          {new Date((isDeleted ? p.deletedAt : p.createdAt) ?? 0).toLocaleDateString()}
                                        </td>
                                        <td className="w-[140px] p-3">
                                          <div className="flex items-center justify-end gap-1">
                                            <RowAction icon={Eye} label="View" onClick={() => setViewingProduct(p)} />
                                            {isDeleted ? (
                                              <RowAction icon={RotateCcw} label="Restore" tone="success" onClick={() => requestManageRestore(p.id)} />
                                            ) : (
                                              <>
                                                <RowAction icon={Edit2} label="Edit" onClick={() => openEdit(p)} />
                                                <RowAction icon={Trash2} label="Delete" tone="danger" onClick={() => requestManageDelete(p.id)} />
                                              </>
                                            )}
                                          </div>
                                        </td>
                                      </tr>
                                    );
                                  })}
                                </tbody>
                              </table>
                            </div>

                            <div className="space-y-3 md:hidden">
                              {manageProducts.map((p) => {
                                const cover = p.media.images[0];
                                const collectionName = collectionNameFor(p.collectionId);
                                const isDeleted = !!p.deletedAt;
                                return (
                                  <div key={p.id} data-testid="manage-product-card" className="rounded-xl border border-[#e5e7eb] bg-white p-3 shadow-sm">
                                    <div className="flex items-start gap-3">
                                      {cover ? (
                                        <img src={cover} alt={p.title} className="h-16 w-16 shrink-0 rounded-lg border border-[#e5e7eb] object-cover bg-slate-100" onError={(e) => { (e.target as HTMLImageElement).src = 'https://via.placeholder.com/80x80?text=IMG'; }} />
                                      ) : (
                                        <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-lg border border-[#e5e7eb] bg-slate-100"><ImageIcon className="h-5 w-5 text-slate-400" /></div>
                                      )}
                                      <div className="min-w-0 flex-1">
                                        <p className="truncate text-sm font-semibold text-[#0b1320]">{p.title}</p>
                                        <p className="mt-0.5 truncate text-xs text-slate-500">{[p.brand, collectionName].filter(Boolean).join(' · ')}</p>
                                        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                                          <span className="font-bold text-[#0b1320]">{naira(p.priceKobo)}</span>
                                          <span className={`text-xs font-bold ${p.stockCount === 0 ? 'text-rose-600' : p.stockCount <= 5 ? 'text-amber-600' : 'text-emerald-600'}`}>
                                            {p.stockCount === 0 ? 'Out of stock' : p.stockCount <= 5 ? `Low (${p.stockCount})` : `${p.stockCount} in stock`}
                                          </span>
                                          <span className={`rounded-full border px-1.5 py-0.5 text-[10px] font-bold ${isDeleted ? 'bg-slate-100 text-slate-600 border-[#e5e7eb]' : p.isActive ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-slate-100 text-slate-600 border-[#e5e7eb]'}`}>
                                            {isDeleted ? 'Deleted' : p.isActive ? 'Active' : 'Inactive'}
                                          </span>
                                        </div>
                                        <p className="mt-1 text-[11px] text-slate-400">{new Date((isDeleted ? p.deletedAt : p.createdAt) ?? 0).toLocaleDateString()}</p>
                                      </div>
                                    </div>
                                    <div className={`mt-3 grid gap-2 ${isDeleted ? 'grid-cols-2' : 'grid-cols-3'}`}>
          <button
            type="button"
            aria-label="View"
            onClick={() => setViewingProduct(p)}
                                        className="inline-flex h-11 items-center justify-center gap-1.5 rounded-lg border border-[#e5e7eb] bg-white text-xs font-bold text-slate-700 hover:bg-[#f8fafc]"
                                      >
                                        <Eye className="h-4 w-4" /> View
                                      </button>
                                      {isDeleted ? (
                                        <button
                                          type="button"
                                          aria-label="Restore"
                                          onClick={() => requestManageRestore(p.id)}
                                          className="inline-flex h-11 items-center justify-center gap-1.5 rounded-lg border border-emerald-200 bg-white text-xs font-bold text-emerald-700 hover:bg-emerald-50"
                                        >
                                          <RotateCcw className="h-4 w-4" /> Restore
                                        </button>
                                      ) : (
                                        <>
                                          <button
                                            type="button"
                                            aria-label="Edit"
                                            onClick={() => openEdit(p)}
                                            className="inline-flex h-11 items-center justify-center gap-1.5 rounded-lg border border-[#e5e7eb] bg-white text-xs font-bold text-slate-700 hover:bg-[#f8fafc]"
                                          >
                                            <Edit2 className="h-4 w-4" /> Edit
                                          </button>
                                          <button
                                            type="button"
                                            aria-label="Delete"
                                            onClick={() => requestManageDelete(p.id)}
                                            className="inline-flex h-11 items-center justify-center gap-1.5 rounded-lg border border-red-200 bg-white text-xs font-bold text-red-600 hover:bg-red-50"
                                          >
                                            <Trash2 className="h-4 w-4" /> Delete
                                          </button>
                                        </>
                                      )}
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </>
                        )}

                        <div className="sticky bottom-0 z-10 -mx-3 mt-3 flex flex-col gap-3 bg-white px-3 py-3 backdrop-blur sm:flex-row sm:items-center sm:justify-between sm:mx-0 sm:pb-0">
                          <div className="text-xs text-slate-500">
                            Showing <span className="font-bold text-[#0b1320]">{manageStart}</span>–<span className="font-bold text-[#0b1320]">{manageEnd}</span> of <span className="font-bold text-[#0b1320]">{manageTotal}</span>
                          </div>
                          <div className="flex flex-wrap items-center gap-2">
                            <button onClick={() => manageGoToPage(managePage - 1)} disabled={managePage === 1} className="h-9 px-3 rounded-lg border border-[#e5e7eb] text-sm font-semibold text-[#0b1320] disabled:opacity-40 disabled:cursor-not-allowed hover:bg-[#f8fafc] transition-colors">Previous</button>
                            <div className="flex items-center gap-1">
                              {(() => {
                                const pages: number[] = [];
                                const add = (n: number) => { if (n >= 1 && n <= managePageCount && !pages.includes(n)) pages.push(n); };
                                add(1); add(managePageCount);
                                for (let i = managePage - 2; i <= managePage + 2; i++) add(i);
                                return pages.sort((a, b) => a - b).map((n) => (
                                  <button key={n} onClick={() => manageGoToPage(n)} className={`h-9 w-9 rounded-lg text-sm font-semibold transition-colors ${managePage === n ? 'bg-[#0b1320] text-white' : 'border border-[#e5e7eb] text-[#0b1320] hover:bg-[#f8fafc]'}`}>{n}</button>
                                ));
                              })()}
                            </div>
                            <button onClick={() => manageGoToPage(managePage + 1)} disabled={managePage === managePageCount} className="h-9 px-3 rounded-lg border border-[#e5e7eb] text-sm font-semibold text-[#0b1320] disabled:opacity-40 disabled:cursor-not-allowed hover:bg-[#f8fafc] transition-colors">Next</button>
                          </div>
                        </div>
                      </div>
                    )}
                    {manageTab === 'brands' && renderEntityTab({
                      title: 'Brands',
                      items: brands.map((b) => ({ key: b.name, name: b.name, count: b.count })),
                      addLabel: 'Add Brand',
                      onAdd: async (name) => {
                        await addBrand(name);
                        setBrands((prev) => [...prev, { name, count: 0 } as BrandItem]);
                      },
                      onRename: (item) => { const n = window.prompt(`Rename brand "${item.name}":`, item.name); if (n) void manageRename('brand', item.name, n); },
                      onDelete: async (item) => { await manageDeleteEntity('brand', item.name, 'brand'); const res = await api.admin.brands.$get(); if (res.ok) setBrands((await res.json()) as BrandItem[]); },
                      onBatchDelete: async () => { await manageBatchDeleteEntity(); return { succeeded: manageBatchResult?.succeeded ?? 0, failed: manageBatchResult?.failed ?? 0 }; },
                    })}
                    {manageTab === 'categories' && renderEntityTab({
                      title: 'Categories',
                      items: collections.map((c) => ({ key: c.id, name: c.name, count: c.productCount ?? 0 })),
                      addLabel: 'Add Category',
                      onAdd: async (name) => {
                        const res = await api.admin.collections.$post({ json: { name, slug: slugify(name), description: '' } });
                        if (!res.ok) throw new Error('Failed to create category');
                        const created = (await res.json()) as Collection;
                        setCollections((prev) => [...prev, created]);
                      },
                      onRename: (item) => { const n = window.prompt(`Rename category "${item.name}":`, item.name); if (n) void manageRename('category', item.key, n); },
                      onDelete: async (item) => { await manageDeleteEntity('category', item.key, 'category'); const res = await api.admin.collections.$get(); if (res.ok) setCollections((await res.json()) as Collection[]); },
                      onBatchDelete: async () => { await manageBatchDeleteEntity(); return { succeeded: manageBatchResult?.succeeded ?? 0, failed: manageBatchResult?.failed ?? 0 }; },
                    })}
                    {manageTab === 'tags' && renderEntityTab({
                      title: 'Tags',
                      items: [...tags, ...createdTags.map((name) => ({ name, count: 0 }))].map((t, i) => ({ key: `tag-${i}-${t.name}`, name: t.name, count: t.count })),
                      addLabel: 'Add Tag',
                      onAdd: async (name) => {
                        await addTag(name);
                        setTags((prev) => [...prev, { name, count: 0 } as TagItem]);
                      },
                      onRename: (item) => { const n = window.prompt(`Rename tag "${item.name}":`, item.name); if (n) void manageRename('tag', item.name, n); },
                      onDelete: async (item) => { await manageDeleteEntity('tag', item.name, 'tag'); const res = await api.admin.tags.$get(); if (res.ok) setTags((await res.json()) as TagItem[]); },
                      onBatchDelete: async () => { await manageBatchDeleteEntity(); return { succeeded: manageBatchResult?.succeeded ?? 0, failed: manageBatchResult?.failed ?? 0 }; },
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>, document.body)}

      {/* View product modal */}
        {viewingProduct && createPortal(
          <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/60 p-0 backdrop-blur-sm sm:p-4" onClick={() => setViewingProduct(null)}>
            <div className="flex h-full w-full max-w-2xl flex-col overflow-hidden bg-white shadow-2xl sm:h-auto sm:max-h-[90vh] sm:rounded-2xl" role="dialog" aria-modal="true" aria-label="View product" onClick={(e) => e.stopPropagation()}>
              <div className="flex shrink-0 items-center justify-between border-b border-[#e5e7eb] px-4 py-2.5 sm:px-5">
                <h3 className="text-base font-bold text-[#0b1320] sm:text-lg">View Product</h3>
                <button onClick={() => setViewingProduct(null)} aria-label="Close product view" className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-400 hover:text-[#0b1320]"><X className="h-5 w-5" /></button>
              </div>
              <div className="flex-1 overflow-y-auto p-4 sm:p-5">
                {viewingProduct.deletedAt && (
                  <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
                    This product was deleted on {new Date(viewingProduct.deletedAt).toLocaleDateString()}.
                  </div>
                )}
                <div className="overflow-hidden rounded-xl border border-[#e5e7eb] bg-[#f8fafc]">
                  {viewingProduct.media.images[0] ? (
                    <img src={viewingProduct.media.images[0]} alt={viewingProduct.title} className="max-h-80 w-full object-cover" onError={(e) => { (e.target as HTMLImageElement).src = 'https://via.placeholder.com/800x400?text=IMG'; }} />
                  ) : (
                    <div className="flex h-40 items-center justify-center bg-slate-100"><ImageIcon className="h-8 w-8 text-slate-400" /></div>
                  )}
                </div>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <div className="rounded-xl border border-[#e5e7eb] p-3">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Brand</p>
                    <p className="mt-1 text-sm font-semibold text-[#0b1320]">{viewingProduct.brand || '—'}</p>
                  </div>
                  <div className="rounded-xl border border-[#e5e7eb] p-3">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Category</p>
                    <p className="mt-1 text-sm font-semibold text-[#0b1320]">{collectionNameFor(viewingProduct.collectionId)}</p>
                  </div>
                  <div className="rounded-xl border border-[#e5e7eb] p-3">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Price</p>
                    <p className="mt-1 text-sm font-bold text-[#0b1320]">{naira(viewingProduct.priceKobo)}</p>
                  </div>
                  <div className="rounded-xl border border-[#e5e7eb] p-3">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Stock</p>
                    <p className={`mt-1 text-sm font-bold ${viewingProduct.stockCount === 0 ? 'text-rose-600' : viewingProduct.stockCount <= 5 ? 'text-amber-600' : 'text-emerald-600'}`}>
                      {viewingProduct.stockCount === 0 ? 'Out of stock' : viewingProduct.stockCount <= 5 ? `Low (${viewingProduct.stockCount})` : `${viewingProduct.stockCount} in stock`}
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#e5e7eb] p-3">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Status</p>
                    <p className="mt-1 text-sm font-semibold text-[#0b1320]">{viewingProduct.deletedAt ? 'Deleted' : viewingProduct.isActive ? 'Active' : 'Inactive'}</p>
                  </div>
                  <div className="rounded-xl border border-[#e5e7eb] p-3">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{viewingProduct.deletedAt ? 'Deleted at' : 'Created at'}</p>
                    <p className="mt-1 text-sm font-semibold text-[#0b1320]">
                      {new Date(viewingProduct.deletedAt ?? viewingProduct.createdAt ?? 0).toLocaleDateString()}
                    </p>
                  </div>
                </div>
                {viewingProduct.media.videos.length > 0 && (
                  <div className="mt-4 space-y-2">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Videos</p>
                    {viewingProduct.media.videos.map((url, i) => (
                      <video key={`${url}-${i}`} src={url} controls preload="metadata" className="w-full rounded-xl border border-[#e5e7eb] bg-black" />
                    ))}
                  </div>
                )}
                {viewingProduct.tags.length > 0 && (
                  <div className="mt-4 flex flex-wrap gap-2">
                    {viewingProduct.tags.map((tag) => (
                      <span key={tag} className="rounded-full border border-[#e5e7eb] bg-white px-2.5 py-1 text-[10px] font-bold text-slate-600">{tag}</span>
                    ))}
                  </div>
                )}
                {viewingProduct.description && (
                  <div className="mt-4">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Description</p>
                    <p className="mt-1 whitespace-pre-line text-sm text-slate-600">{viewingProduct.description}</p>
                  </div>
                )}
                <p className="mt-4 break-all text-[11px] text-slate-400">Slug: {viewingProduct.slug}</p>
              </div>
              <div className="flex shrink-0 justify-end border-t border-[#e5e7eb] px-4 py-3 sm:px-5">
                <button onClick={() => setViewingProduct(null)} className="px-4 py-2 rounded-xl border border-[#e5e7eb] text-sm font-bold text-slate-600 hover:bg-[#f8fafc]">Close</button>
              </div>
            </div>
          </div>, document.body)}

        {/* Delete / restore confirmation */}
        {manageConfirm && createPortal(
          <div role="dialog" aria-modal="true" aria-label="Confirm delete or restore" className="fixed inset-0 z-[130] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm" onClick={() => setManageConfirm(null)}>
            <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl" onClick={(e) => e.stopPropagation()}>
              <h3 className="font-bold text-[#0b1320]">{manageConfirm.kind === 'delete' ? 'Delete product?' : 'Restore product?'}</h3>
              <p className="mt-2 text-sm text-slate-600">
                {manageConfirm.kind === 'delete'
                  ? `Are you sure you want to delete "${manageConfirm.product.title}"? It can be restored from Recently Deleted.`
                  : `Are you sure you want to restore "${manageConfirm.product.title}"?`}
              </p>
              <div className="mt-6 flex gap-3">
                <button onClick={() => setManageConfirm(null)} className="flex-1 py-2 rounded-xl border border-[#e5e7eb] text-sm font-bold text-slate-600 hover:bg-[#f8fafc]">Cancel</button>
                <button
                  onClick={confirmManageAction}
                  disabled={deleting}
                  className={`flex-1 py-2 rounded-xl text-sm font-bold disabled:opacity-50 ${manageConfirm.kind === 'delete' ? 'bg-red-600 text-white hover:bg-red-700' : 'bg-[#e5b93b] text-[#0b1320] hover:bg-[#d4a72c]'}`}
                >
                  {deleting ? 'Working…' : manageConfirm.kind === 'delete' ? 'Delete' : 'Restore'}
                </button>
              </div>
            </div>
          </div>, document.body)}

      </main>
    </div>
  );
}
