import { useProducts } from '../../hooks/useProducts';
import { ProductCard } from '../catalog/ProductCard';

export function NewArrivals() {
  const { data } = useProducts({});
  return (
    <section className="mx-auto max-w-6xl px-5 py-16">
      <p className="text-xs font-bold uppercase tracking-widest text-[#c9a96e]">Just In</p>
      <h2 className="mb-6 text-2xl font-black text-[#333a4a]">New Arrivals</h2>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {data?.items.slice(0, 8).map((p) => <ProductCard key={p.id} product={p} />)}
      </div>
    </section>
  );
}
