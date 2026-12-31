import { Link } from '@tanstack/react-router';
import { ArrowRight } from 'lucide-react';
import { useProducts } from '../../hooks/useProducts';
import { ProductCard } from '../catalog/ProductCard';

export function NewArrivals() {
  const { data } = useProducts({});
  return (
    <section className="mx-auto max-w-6xl px-5 py-16 motion-rise">
      <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-[#c9a96e]">Just In</p>
          <h2 className="motion-rise mt-1 text-2xl font-black text-[#333a4a]">New Arrivals</h2>
        </div>
        <Link
          to="/products"
          className="inline-flex items-center gap-1.5 whitespace-nowrap pb-1 text-sm font-semibold text-navy hover:text-gold"
        >
          View All Products <ArrowRight className="inline h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {data?.items.slice(0, 8).map((p) => <ProductCard key={p.id} product={p} />)}
      </div>
    </section>
  );
}
