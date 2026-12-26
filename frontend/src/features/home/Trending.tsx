import { useProducts } from '../../hooks/useProducts';
import { ProductCard } from '../catalog/ProductCard';

export function Trending() {
  const { data } = useProducts({ sort: 'top-sold' });
  const items = data?.items ?? [];
  return (
    <section className="mx-auto max-w-6xl px-5 py-16 max-h-screen overflow-y-auto">
      <div className="mb-6 flex items-center gap-2">
        <span className="text-xl text-[#c9a96e]">★</span>
        <h2 className="text-2xl font-black text-[#333a4a]">Trending Now</h2>
      </div>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
        {items.slice(0, 8).map((p) => <ProductCard key={p.id} product={p} />)}
      </div>
    </section>
  );
}