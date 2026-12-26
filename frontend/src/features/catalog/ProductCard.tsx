import { Link } from '@tanstack/react-router';
import { Star, ShoppingCart } from 'lucide-react';
import type { Product } from '../../lib/api';
import { formatPrice } from '../../lib/format';

const badgeStyles: Record<string, string> = {
  HOT: 'bg-red-600 text-white',
  LIMITED: 'bg-amber-400 text-slate-950',
  CLASSIC: 'bg-amber-400 text-slate-950',
  NEW: 'bg-amber-400 text-slate-950',
  EXCLUSIVE: 'bg-amber-400 text-slate-950',
};

export function ProductCard({ product }: { product: Product }) {
  const tag = (product.tags ?? [])[0];
  const badge = tag ? badgeStyles[tag.toUpperCase()] : undefined;
  const soldOut = (product.stockCount ?? 10) <= 0;

  const rating = product.ratingAvg ?? 0;

  const compareAt = product.compareAtKobo;
  const discount =
    compareAt && compareAt > product.priceKobo
      ? Math.round(((compareAt - product.priceKobo) / compareAt) * 100)
      : null;

  return (
    <div className="group bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition-all duration-300">
      <div className="relative aspect-[4/3] w-full bg-slate-50 overflow-hidden">
        <Link to="/products/$slug" params={{ slug: product.slug }} className="block h-full">
          <img
            src={(product.media?.images ?? [''])[0]}
            alt={product.title}
            loading="lazy"
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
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

        <div className="absolute inset-x-0 bottom-0 z-10 bg-gradient-to-t from-[#0b1320]/90 to-transparent px-3 pb-3 pt-2 flex items-center justify-between gap-2 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
          <button
            className="flex-1 bg-white px-3 py-1.5 rounded-lg text-[10px] font-bold text-[#0b1320] uppercase tracking-wider hover:bg-[#e5b93b] transition-colors"
          >
            Quick View
          </button>
        </div>
      </div>

      <div className="p-3">
        <p className="text-[10px] font-semibold uppercase tracking-widest text-slate-400">{product.brand}</p>
        <h3 className="mt-0.5 text-xs sm:text-sm font-semibold text-slate-900 truncate">{product.title}</h3>

        <div className="mt-2 flex items-center gap-1">
          {[1, 2, 3, 4, 5].map(() => (
            <Star key="star" className="h-3 w-3 fill-amber-400 text-amber-400" aria-hidden="true" />
          ))}
          <span className="ml-1 text-[10px] text-slate-500">{rating.toFixed(1)}</span>
        </div>

        <div className="mt-2 flex items-start justify-between">
          <span className="text-sm font-bold text-[#0b1320]">{formatPrice(product.priceKobo)}</span>
          {!soldOut && (
            <div className="flex flex-col items-end gap-1">
              <button className="w-8 h-8 rounded-full bg-slate-100 hover:bg-[#e5b93b] text-[#0b1320] flex items-center justify-center transition-colors" aria-label="Add to cart">
                <ShoppingCart className="h-4 w-4" />
              </button>
              <button className="text-[10px] font-bold text-[#e5b93b] hover:text-[#b38910] underline underline-offset-2 hover:underline transition-colors">
                Buy Now
              </button>
            </div>
          )}
        </div>

        {discount && (
          <p className="mt-1 text-[10px] font-bold text-emerald-600">-{discount}%</p>
        )}
      </div>
    </div>
  );
}
