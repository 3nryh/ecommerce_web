import { Link } from '@tanstack/react-router';
import { Heart } from 'lucide-react';
import type { Product } from '../../lib/api';
import { api } from '../../lib/api';
import { formatPrice } from '../../lib/format';
import { useMe } from '../../hooks/useMe';
import { useWishlist } from '../../hooks/useWishlist';
import { useUi } from '../../store/ui';

const badgeStyles: Record<string, string> = {
  HOT: 'bg-navy text-gold',
  LIMITED: 'bg-gold text-navy',
  CLASSIC: 'bg-navy/90 text-white',
  NEW: 'bg-white/90 text-navy',
  EXCLUSIVE: 'bg-gold/90 text-navy',
};

export function ProductCard({ product }: { product: Product }) {
  const openQuickView = useUi((s) => s.openQuickView);
  const notify = useUi((s) => s.notify);
  const { data: me } = useMe();
  const { data: wishes, refetch } = useWishlist(!!me);
  const wished = wishes?.some((w) => w.id === product.id);
  const tag = (product.tags ?? [])[0];
  const badge = tag ? badgeStyles[tag.toUpperCase()] : undefined;

  const toggleWish = async (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!me) {
      notify('Sign in to save this item');
      return;
    }
    try {
      const route = api.wishlist[':productId'];
      const param = { productId: product.id };
      await (wished ? route.$delete({ param }) : route.$put({ param }));
      await refetch();
    } catch {
      notify('Could not update wishlist');
    }
  };

  return (
    <div className="group">
      <div className="relative aspect-[4/5] overflow-hidden rounded-xl bg-slate-100">
        <Link to="/products/$slug" params={{ slug: product.slug }} className="block h-full">
          <img
            src={(product.media?.images ?? [''])[0]}
            alt={product.title}
            loading="lazy"
            onError={(e) => {
              e.currentTarget.style.display = 'none';
            }}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        </Link>

        {tag && badge && (
          <span className={`absolute left-3 top-3 z-20 rounded-full px-2.5 py-1 text-[10px] font-black uppercase tracking-wider shadow-sm ${badge}`}>
            {tag.toUpperCase()}
          </span>
        )}

        <button
          type="button"
          onClick={toggleWish}
          className="absolute right-3 top-3 z-20 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-navy shadow-sm backdrop-blur-sm transition-colors hover:bg-white"
          aria-label={wished ? 'Remove from wishlist' : 'Add to wishlist'}
        >
          <Heart className={`h-4 w-4 ${wished ? 'fill-red-500 text-red-500' : ''}`} />
        </button>

        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            openQuickView(product);
          }}
          className="absolute bottom-3 left-1/2 z-20 -translate-x-1/2 rounded-full border border-white/70 bg-white/90 px-4 py-2 text-[11px] font-bold text-navy shadow-sm backdrop-blur-sm transition-all duration-300 focus-visible:opacity-100 sm:translate-y-2 sm:opacity-0 sm:group-hover:translate-y-0 sm:group-hover:opacity-100"
        >
          Quick View
        </button>
      </div>

      <div className="mt-3">
        <Link to="/products/$slug" params={{ slug: product.slug }} className="block">
          <p className="text-xs uppercase tracking-wider text-slate-400">{product.brand}</p>
          <p className="mt-1 text-sm font-semibold text-slate-900">{product.title}</p>
          <p className="mt-1 text-sm font-bold text-slate-950">{formatPrice(product.priceKobo)}</p>
        </Link>
      </div>
    </div>
  );
}