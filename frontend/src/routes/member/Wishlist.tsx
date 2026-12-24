import { EmptyState } from '../../components/ui/EmptyState';
import { ProductCard } from '../../features/catalog/ProductCard';
import { useWishlist } from '../../hooks/useWishlist';

export function Wishlist() {
  const { data } = useWishlist();
  if (data && !data.length) return <EmptyState message="Your wishlist is empty." />;
  return (
    <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
      {data?.map((p) => <ProductCard key={p.id} product={p} />)}
    </div>
  );
}
