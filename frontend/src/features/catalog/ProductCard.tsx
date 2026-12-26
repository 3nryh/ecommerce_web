import { Link, useNavigate } from '@tanstack/react-router';
import { Star, ShoppingCart } from 'lucide-react';
import type { Product } from '../../lib/api';
import { formatPrice } from '../../lib/format';
import { useUi } from '../../store/ui';
import { useCart } from '../../store/cart';

const badgeStyles: Record<string, string> = {
  HOT: 'bg-red-600 text-white',
  LIMITED: 'bg-amber-400 text-slate-950',
  CLASSIC: 'bg-amber-400 text-slate-950',
  NEW: 'bg-amber-400 text-slate-950',
  EXCLUSIVE: 'bg-amber-400 text-slate-950',
};

export function ProductCard({ product }: { product: Product }) {
  const navigate = useNavigate();
  const openQuickView = useUi((s) => s.openQuickView);
  const notify = useUi((s) => s.notify);
  const addToCart = useCart((s) => s.add);
  const tag = (product.tags ?? [])[0];
  const badge = tag ? badgeStyles[tag.toUpperCase()] : undefined;
  const soldOut = (product.stockCount ?? 10) <= 0;

  const rating = product.ratingAvg ?? 0;

  const compareAt = product.compareAtKobo;
  const discount =
    compareAt && compareAt > product.priceKobo
      ? Math.round(((compareAt - product.priceKobo) / compareAt) * 100)
      : null;

  const handleAddToCart = () => {
    if (soldOut) return;
    addToCart(product);
    notify('Added to cart');
  };

  const handleBuyNow = () => {
    if (soldOut) return;
    addToCart(product);
    navigate({ to: '/checkout' });
  };

  return (
    <div className="group bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-all duration-300">
      <div className="relative aspect-square w-full bg-slate-50 overflow-hidden">
        <Link to="/products/$slug" params={{ slug: product.slug }} className="block h-full">
          <img
            src={(product.media?.images ?? [''])[0]}
            alt={product.title}
            loading="lazy"
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        </Link>

        {tag && badge && (
          <span className={`absolute top-3 right-3 z-20 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider shadow-sm ${badge}`}>
            {tag.toUpperCase()}
          </span>
        )}

        {soldOut && (
          <span className="absolute top-3 left-3 z-20 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white shadow-sm bg-slate-900/90">
            OUT OF STOCK
          </span>
        )}

        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            openQuickView(product);
          }}
          className="absolute bottom-1/2 left-1/2 z-20 -translate-x-1/2 rounded-full border border-white/70 bg-white/90 px-4 py-2 text-[11px] font-bold text-navy shadow-sm backdrop-blur-sm transition-all duration-300 opacity-0 group-hover:opacity-100 focus-visible:opacity-100"
          aria-label="Quick view"
        >
          Quick View
        </button>
      </div>

      <div className="p-3.5">
        <p className="text-[10px] font-semibold uppercase tracking-widest text-slate-400">{product.brand}</p>
        <h3 className="mt-0.5 text-sm font-bold text-slate-900 truncate">{product.title}</h3>

        <div className="mt-2 flex items-center gap-1">
          {[1, 2, 3, 4, 5].map(() => (
            <Star key="star" className="h-3.5 w-3.5 fill-amber-400 text-amber-400" aria-hidden="true" />
          ))}
          <span className="ml-1 text-[11px] text-slate-500">{rating.toFixed(1)}</span>
        </div>

        <div className="mt-2 flex items-baseline gap-1">
          <span className="text-sm font-extrabold text-slate-950">{formatPrice(product.priceKobo)}</span>
          {compareAt && compareAt > product.priceKobo && (
            <span className="text-xs line-through text-rose-400 ml-1">{formatPrice(compareAt)}</span>
          )}
        </div>

        {discount && (
          <p className="mt-0.5 text-[11px] font-bold text-emerald-600">-{discount}%</p>
        )}

        <div className="grid grid-cols-2 gap-2 mt-3.5 pt-3 border-t border-slate-100">
          <button
            type="button"
            disabled={soldOut}
            onClick={handleAddToCart}
            className={`border border-slate-300 hover:border-[#0b1320] text-[#0b1320] text-xs font-semibold py-2 rounded-lg transition-colors flex items-center justify-center gap-1.5 ${soldOut ? 'opacity-50 cursor-not-allowed' : ''}`}
          >
            <ShoppingCart className="h-3.5 w-3.5" aria-hidden="true" />
            Add to Cart
          </button>
          <button
            type="button"
            disabled={soldOut}
            onClick={handleBuyNow}
            className={`bg-[#e5b93b] hover:bg-[#d4a72c] text-[#0b1320] text-xs font-bold py-2 rounded-lg transition-colors shadow-sm ${soldOut ? 'opacity-50 cursor-not-allowed' : ''}`}
          >
            Buy Now
          </button>
        </div>
      </div>
    </div>
  );
}
