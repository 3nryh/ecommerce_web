import { useEffect, useRef, useState } from 'react';
import { EmptyState } from '../../components/ui/EmptyState';
import { Spinner } from '../../components/ui/Spinner';
import { Filters } from '../../features/catalog/Filters';
import { ProductCard } from '../../features/catalog/ProductCard';
import { useProducts, type Filters as Values } from '../../hooks/useProducts';
import { useCatalogPreferences } from '../../hooks/useCatalogPreferences';
import { useMe } from '../../hooks/useMe';

export function Catalog() {
  const { data: me } = useMe();
  const { prefs, loaded, save, saveToAccount } = useCatalogPreferences(me?.id ?? null);
  const initialized = useRef(false);
  const meRef = useRef(me);
  meRef.current = me;
  const saveRef = useRef(save);
  saveRef.current = save;
  const saveToAccountRef = useRef(saveToAccount);
  saveToAccountRef.current = saveToAccount;

  const urlParams = new URLSearchParams(window.location.search);
  const initial: Values = {};
  if (urlParams.get('collection')) initial.collection = urlParams.get('collection')!;
  if (urlParams.get('brand')) initial.brand = urlParams.get('brand')!;
  if (urlParams.get('q')) initial.q = urlParams.get('q')!;
  if (urlParams.get('tag')) initial.tag = urlParams.get('tag')!;
  if (urlParams.get('sort')) initial.sort = urlParams.get('sort')!;

  const [filters, setFilters] = useState<Values>(initial);

  // Opening /products without any filter params resets all filters.
  const search = window.location.search;
  useEffect(() => {
    const p = new URLSearchParams(search);
    const hasFilter = ['collection', 'brand', 'q', 'tag'].some((k) => Boolean(p.get(k)));
    if (!hasFilter) {
      setFilters({});
    }
  }, [search]);

  // Load saved preferences on first mount.
  useEffect(() => {
    if (!loaded || initialized.current) return;
    initialized.current = true;
    const fromPrefs: Values = {};
    if (prefs.sort) fromPrefs.sort = prefs.sort;
    if (prefs.filters) {
      if (prefs.filters.q) fromPrefs.q = prefs.filters.q;
      if (prefs.filters.brand) fromPrefs.brand = prefs.filters.brand;
      if (prefs.filters.tag) fromPrefs.tag = prefs.filters.tag;
      if (prefs.filters.collection) fromPrefs.collection = prefs.filters.collection;
    }
    const merged = { ...initial, ...fromPrefs };
    if (Object.keys(merged).length > 0) setFilters(merged);
  }, [loaded, prefs, initial]);

  // Persist filter/sort changes to localStorage and (if signed in) to the account.
  // Debounced: only saves after 1s, only if value differs.
  useEffect(() => {
    if (!initialized.current) return;
    const next: { sort?: string; filters?: Partial<Values> } = {};
    if (filters.sort) next.sort = filters.sort;
    const savedFilters: Partial<Values> = {};
    if (filters.q) savedFilters.q = filters.q;
    if (filters.brand) savedFilters.brand = filters.brand;
    if (filters.tag) savedFilters.tag = filters.tag;
    if (filters.collection) savedFilters.collection = filters.collection;
    if (Object.keys(savedFilters).length > 0) next.filters = savedFilters;
    if (Object.keys(next).length > 0) {
      saveRef.current(next);
      if (meRef.current) saveToAccountRef.current(next);
    }
  }, [filters]);

  const { data, error } = useProducts(filters);
  const page = data?.page ?? 1;
  const go = (n: number) => setFilters({ ...filters, page: String(n) });
  const itemCount = data?.total ?? 0;
  return (
    <>
      <section className="bg-[#0b1320] border-t border-white/10 py-14 relative overflow-hidden">
        <div className="absolute inset-0 -z-10">
          <div
            className="w-[700px] h-[700px] rounded-full bg-[#b4860b]/8 blur-[140px]"
            style={{ top: '-220px', right: '-260px' }}
          />
          <div
            className="w-[500px] h-[500px] rounded-full bg-[#e5b93b]/8 blur-[120px]"
            style={{ bottom: '-180px', left: '-160px' }}
          />
        </div>
        <div className="max-w-7xl mx-auto px-6 relative">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#b4860b] mb-2">FULL COLLECTION</p>
              <h2 className="text-3xl font-bold text-white mb-1 tracking-tight">Explore Our Catalog</h2>
              <p className="text-sm text-slate-300 max-w-2xl">
                Curated, authenticated pieces ready for fast nationwide delivery across Nigeria.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="px-3 py-1.5 rounded-full bg-white/10 border border-white/20 text-xs font-semibold text-slate-200">
                Showing {itemCount} curated pieces
              </span>
            </div>
          </div>
        </div>
      </section>
      <div className="-mt-8 relative z-10 max-w-7xl mx-auto px-6">
        <div className="bg-white rounded-3xl shadow-lg shadow-slate-900/5 border border-slate-200/80 p-4">
          <Filters value={filters} onChange={setFilters} />
        </div>
      </div>
      {error && <p className="mt-8 text-center text-red-600">{error.message}</p>}
      {!data && !error && <div className="mt-16 text-center"><Spinner /></div>}
      {data?.items.length === 0 && (
        <div className="mt-16 text-center"><EmptyState message="No products match your search." /></div>
      )}
      {data && data.items.length > 0 && (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 mt-10 max-w-7xl mx-auto px-6">
            {data.items.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
          <div className="flex items-center justify-center gap-3 my-10">
            <button disabled={page <= 1} onClick={() => go(page - 1)} className={`inline-flex items-center justify-center h-9 px-4 rounded-xl border border-slate-200 text-xs font-semibold transition-colors ${page <= 1 ? 'opacity-40 cursor-not-allowed' : 'text-navy hover:bg-slate-50'}`}>
              Previous
            </button>
            <span className="inline-flex items-center h-9 px-2 text-xs font-medium text-slate-600">{page} of {data.pages}</span>
            <button disabled={page >= data.pages} onClick={() => go(page + 1)} className={`inline-flex items-center justify-center h-9 px-4 rounded-xl border border-slate-200 text-xs font-semibold transition-colors text-navy hover:bg-[#0b1320] hover:text-[#e5b93b] ${page >= data.pages ? 'opacity-40 cursor-not-allowed' : ''}`}>
              Next
            </button>
          </div>
        </>
      )}
    </>
  );
}
