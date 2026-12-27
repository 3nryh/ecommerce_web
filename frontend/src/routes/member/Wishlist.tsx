import { Link } from '@tanstack/react-router';
import { ProductCard } from '../../features/catalog/ProductCard';
import { useWishlist } from '../../store/wishlist';

export function Wishlist() {
  const { items } = useWishlist();
  return (
    <div>
      <section className="bg-[#0b1320] py-10">
        <div className="max-w-6xl mx-auto px-6">
          <p className="text-xs font-bold uppercase tracking-widest text-[#b4860b]">MY ACCOUNT</p>
          <h1 className="mt-1 text-3xl font-black text-white">My Wishlist</h1>
        </div>
      </section>
      <div className="max-w-6xl mx-auto px-6 py-8">
        {items.length === 0 ? (
          <div className="py-16 text-center">
            <p className="text-gray-500">Your wishlist is empty.</p>
            <Link to="/products" className="mt-4 inline-block rounded-full bg-[#e5b93b] px-6 py-2 text-sm font-bold text-[#0b1320] hover:bg-[#b38910]">
              Explore Catalog
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {items.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        )}
      </div>
    </div>
  );
}