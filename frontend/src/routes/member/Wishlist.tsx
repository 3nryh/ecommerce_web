import { useEffect } from 'react';
import { Link } from '@tanstack/react-router';
import { ProductCard } from '../../features/catalog/ProductCard';
import { useWishlist } from '../../store/wishlist';

export function Wishlist() {
  const { items, fetchWishlist, loading } = useWishlist();
  useEffect(() => { void fetchWishlist(); }, [fetchWishlist]);
  return (
    <div>
      <section className="bg-[#0b1320] py-10 w-full">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-bold uppercase tracking-widest text-[#b4860b]">MY ACCOUNT</p>
          <h1 className="mt-1 text-3xl font-black text-white">My Wishlist</h1>
        </div>
      </section>
      <div className="max-w-7xl mx-auto px-6 py-8 mt-10">
        {loading ? (
          <div className="py-16 text-center"><p className="text-gray-500">Loading…</p></div>
        ) : items.length === 0 ? (
          <div className="py-16 text-center">
            <p className="text-gray-500">Your wishlist is empty.</p>
            <Link to="/products" className="mt-4 inline-block rounded-full bg-[#e5b93b] px-6 py-3 text-sm font-bold text-[#0b1320] hover:bg-[#b38910] min-h-[44px]">
              Explore Catalog
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            {items.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        )}
      </div>
    </div>
  );
}