import { useState } from 'react';
import { Link, useNavigate } from '@tanstack/react-router';
import { useMe } from '../../hooks/useMe';
import { Heart, ShoppingCart } from 'lucide-react';
import type { Product } from '../../lib/api';
import { formatPrice } from '../../lib/format';
import { useUi } from '../../store/ui';
import { useWishlist } from '../../store/wishlist';
import { useCart } from '../../store/cart';

const PLACEHOLDER = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="400" height="300" viewBox="0 0 400 300"%3E%3Crect fill="%23e2e8f0" width="400" height="300"/%3E%3Ctext x="50%" y="50%" font-family="sans-serif" font-size="16" fill="%2394a3b8" dominant-baseline="middle" text-anchor="middle"%3EImage unavailable%3C/text%3E%3C/svg%3E';

const badgeStyles: Record<string, string> = {
  HOT: 'bg-red-600 text-white',
  LIMITED: 'bg-amber-400 text-slate-950',
  CLASSIC: 'bg-[#0b1320] text-white',
  EXCLUSIVE: 'bg-[#b47d11] text-white',
  NEW: 'bg-[#e5b93b] text-[#0b1320]',
};

export function ProductCard({ product }: { product: Product }) {
  const notify = useUi((s) => s.notify);
  const { toggle: toggleWishlist, has: isSaved } = useWishlist();
  const add = useCart((s) => s.add);
  const { data: me } = useMe();
  const navigate = useNavigate();
  const [checked, setChecked] = useState(false);
  const tag = (product.tags ?? [])[0];
  const badge = tag ? badgeStyles[tag.toUpperCase()] : undefined;
  const soldOut = (product.stockCount ?? 10) <= 0;

  const compareAt = product.compareAtKobo;
  const market = compareAt ?? null;
  const selling = product.priceKobo;
  const hasMarket = market != null && market > 0;
  const pct = hasMarket ? Math.round(((selling - market!) / market!) * 100) : 0;
  const showPct = hasMarket && pct !== 0;

  const saved = isSaved(product.id);

  return (
    <>
    <div className="group bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition-all duration-300 motion-card motion-rise">
      <div className="relative aspect-[4/3] w-full bg-slate-50 overflow-hidden">
        <Link to="/products/$slug" params={{ slug: product.slug }} className="block h-full">
          <img
            src={(product.media?.images ?? [''])[0]}
            alt={product.title}
            loading="lazy"
            onError={(e) => { (e.target as HTMLImageElement).src = PLACEHOLDER; }}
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

        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            const wasSaved = saved;
            toggleWishlist(product);
            notify(wasSaved ? 'Removed from wishlist' : 'Saved to wishlist');
          }}
          className={`absolute top-2.5 left-2.5 z-20 w-7 h-7 rounded-full bg-white/90 backdrop-blur-sm shadow-sm flex items-center justify-center text-slate-600 ${saved ? 'text-rose-500 fill-rose-500' : 'hover:text-rose-500'} transition-colors`}
          aria-label={saved ? 'Remove from wishlist' : 'Add to wishlist'}
        >
          <Heart className="h-3.5 w-3.5" fill={saved ? '#dc2626' : 'none'} />
        </button>
      </div>

      <div className="p-3">
        <p className="text-[10px] font-semibold uppercase tracking-widest text-slate-400">{product.brand}</p>
        <h3 className="mt-0.5 text-xs sm:text-sm font-semibold text-slate-900 truncate">{product.title}</h3>

        <div className="mt-2 pt-2 border-t border-slate-100">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-col justify-center min-w-0 w-full sm:w-auto">
              {showPct && (
                <div className="flex items-center gap-1 leading-none">
                  <span className="text-[11px] text-slate-400 line-through whitespace-nowrap">{formatPrice(market!)}</span>
                  <span className={`text-[11px] font-bold whitespace-nowrap ${pct < 0 ? 'text-red-600' : 'text-emerald-600'}`}>{pct > 0 ? '+' : ''}{pct}%</span>
                </div>
              )}
              <span className={`text-xs sm:text-sm font-extrabold text-[#0b1320] whitespace-nowrap ${showPct ? 'leading-tight' : 'leading-none'}`}>
                {formatPrice(selling)}
              </span>
            </div>
            {!soldOut && (
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    add(product);
                    notify(`Added ${product.title} to cart`);
                    setChecked(true);
                    setTimeout(() => setChecked(false), 900);
                  }}
                  className="w-8 h-8 sm:w-7 sm:h-7 rounded-lg bg-slate-100 hover:bg-slate-200 text-[#0b1320] flex items-center justify-center shrink-0 transition-colors"
                  aria-label="Add to cart"
                >
                  {checked ? <span className="text-emerald-600 font-bold">✓</span> : <ShoppingCart className="h-4 w-4 sm:h-3.5 sm:w-3.5" />}
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    if (!me) {
                      navigate({ to: '/login', search: { redirect: `/checkout?mode=buy_now&productId=${product.slug}&qty=1` } });
                      return;
                    }
                    navigate({ to: '/checkout', search: { mode: 'buy_now', productId: product.slug, qty: 1 } });
                  }}
                  className="flex-1 sm:flex-initial px-2.5 py-1.5 rounded-lg bg-[#e5b93b] text-[#0b1320] text-[11px] font-bold text-center whitespace-nowrap transition-colors"
                >
                  Buy Now
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
    </>
  );
}
