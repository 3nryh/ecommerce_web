import { useState, useEffect } from 'react';
import { EmptyState } from '../../components/ui/EmptyState';
import { Spinner } from '../../components/ui/Spinner';
import { Filters } from '../../features/catalog/Filters';
import { ProductCard } from '../../features/catalog/ProductCard';
import { useProducts, type Filters as Values } from '../../hooks/useProducts';

export function Catalog() {
  const initial = (() => {
    const p = new URLSearchParams(window.location.search);
    const f: Values = {};
    if (p.get('collection')) f.collection = p.get('collection')!;
    if (p.get('brand')) f.brand = p.get('brand')!;
    if (p.get('q')) f.q = p.get('q')!;
    if (p.get('tag')) f.tag = p.get('tag')!;
    return f;
  })();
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
