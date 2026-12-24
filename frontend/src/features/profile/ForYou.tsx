import { useRecommendations } from '../../hooks/useRecommendations';
import { ProductCard } from '../catalog/ProductCard';

export function ForYou() {
  const { data } = useRecommendations();
  return (
    <section>
      <h2 className="mb-3 text-xl font-bold">Picked for you</h2>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {data?.map((p) => <ProductCard key={p.id} product={p} />)}
      </div>
    </section>
  );
}
