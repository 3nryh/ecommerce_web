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
      <Filters value={filters} onChange={setFilters} />
      {error && <p className="text-red-600">{error.message}</p>}
      {!data && !error && <Spinner />}
      {data?.items.length === 0 && <EmptyState message="No products match your search." />}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {data?.items.map((p) => <ProductCard key={p.id} product={p} />)}
      </div>
      {data && data.pages > 1 && (
        <div className="mt-6 flex justify-center gap-4">
          <button disabled={page <= 1} onClick={() => go(page - 1)} className="disabled:opacity-30">Previous</button>
          <span>{page} of {data.pages}</span>
          <button disabled={page >= data.pages} onClick={() => go(page + 1)} className="disabled:opacity-30">Next</button>
        </div>
      )}
    </>
  );
}
