import { EmptyState } from '../../components/ui/EmptyState';
import { ProductCard } from '../../features/catalog/ProductCard';
import { useWishlist } from '../../store/wishlist';

export function Wishlist() {
  const { items } = useWishlist();
  if (!items.length) return <EmptyState message="Your wishlist is empty." />;
  return (
    <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
      {items.map((p) => <ProductCard key={p.id} product={p} />)}
    </div>
  );
}
