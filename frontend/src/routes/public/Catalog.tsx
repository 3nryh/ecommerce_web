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
  return (
    <>
      <section className="bg-[#0b1320] border-t border-white/10 py-10 px-4">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#b4860b] mb-2">FULL COLLECTION</p>
        <h2 className="text-2xl font-bold text-white mb-2">Explore Our Catalog</h2>
        <p className="text-sm text-slate-300 max-w-2xl">
          Curated, authenticated pieces ready for fast nationwide delivery across Nigeria.
        </p>
      </section>
      <div className="bg-white border border-slate-200 rounded-2xl p-3 shadow-sm -mt-6 relative z-10 mx-auto max-w-6xl px-4">
        <Filters value={filters} onChange={setFilters} />
      </div>
      {error && <p className="mt-4 text-red-600">{error.message}</p>}
      {!data && !error && <div className="mt-12"><Spinner /></div>}
      {data?.items.length === 0 && (
        <div className="mt-12"><EmptyState message="No products match your search." /></div>
      )}
      {data && data.items.length > 0 && (
        <>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {data.items.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
          <div className="mt-6 flex justify-center gap-4">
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
