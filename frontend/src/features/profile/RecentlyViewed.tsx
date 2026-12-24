import { useViewed } from '../../hooks/useProfile';
import { ProductCard } from '../catalog/ProductCard';

export function RecentlyViewed() {
  const { data } = useViewed();
  if (!data?.length) return null;
  return (
    <section>
      <h2 className="mb-3 text-xl font-bold">Recently viewed</h2>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {data.map((p) => <ProductCard key={p.id} product={p} />)}
      </div>
    </section>
  );
}
