import { useState } from 'react';
import { EmptyState } from '../../components/ui/EmptyState';
import { Spinner } from '../../components/ui/Spinner';
import { Filters } from '../../features/catalog/Filters';
import { ProductCard } from '../../features/catalog/ProductCard';
import { useProducts, type Filters as Values } from '../../hooks/useProducts';

export function Catalog() {
  const [filters, setFilters] = useState<Values>({});
  const { data, error } = useProducts(filters);
  const page = data?.page ?? 1;
  const go = (n: number) => setFilters({ ...filters, page: String(n) });
  const itemCount = data?.items.length ?? 0;
  return (
    <>
      <section className="bg-[#0b1320] border-t border-white/10 relative py-16 overflow-hidden">
        <div className="absolute inset-0 -z-10">
          <div
            className="w-[600px] h-[600px] rounded-full bg-[#b4860b]/10 blur-[120px]"
            style={{ top: '-200px', right: '-200px' }}
          />
          <div
            className="w-[400px] h-[400px] rounded-full bg-[#e5b93b]/10 blur-[100px]"
            style={{ bottom: '-150px', left: '-100px' }}
          />
        </div>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#b4860b] mb-2">FULL COLLECTION</p>
              <h2 className="text-2xl font-bold text-white mb-2">Explore Our Catalog</h2>
              <p className="text-sm text-slate-300 max-w-2xl">
                Curated, authenticated pieces ready for fast nationwide delivery across Nigeria.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="px-3 py-1 rounded-full bg-white/10 border border-white/20 text-xs font-semibold text-slate-200">
                Showing {itemCount} curated pieces
              </span>
            </div>
          </div>
        </div>
      </section>
      <div className="-mt-7 relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white rounded-2xl shadow-lg shadow-slate-900/5 border border-slate-200/80 p-3.5">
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
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mt-8 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            {data.items.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
          <div className="mt-10 flex justify-center gap-4">
            <button disabled={page <= 1} onClick={() => go(page - 1)} className="disabled:opacity-30 disabled:cursor-not-allowed px-3 py-1.5 text-sm border border-slate-200 rounded-lg text-navy hover:bg-slate-50">
              Previous
            </button>
            <span className="text-sm font-semibold text-navy">{page} of {data.pages}</span>
            <button disabled={page >= data.pages} onClick={() => go(page + 1)} className="disabled:opacity-30 disabled:cursor-not-allowed px-3 py-1.5 text-sm border border-slate-200 rounded-lg text-navy hover:bg-slate-50">
              Next
            </button>
          </div>
        </>
      )}
    </>
  );
}
