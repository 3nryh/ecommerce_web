import { Link, useNavigate, useParams } from '@tanstack/react-router';
import { Plus, Minus, Heart, ShieldCheck, Truck, RotateCcw, ShoppingCart, Mail } from 'lucide-react';
import { useState } from 'react';
import { Spinner } from '../../components/ui/Spinner';
import { useProduct } from '../../hooks/useProducts';
import { useMe } from '../../hooks/useMe';
import { api } from '../../lib/api';
import { formatPrice } from '../../lib/format';
import { useCart } from '../../store/cart';
import { useUi } from '../../store/ui';
import { useWishlist } from '../../store/wishlist';

const PLACEHOLDER = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="400" height="300" viewBox="0 0 400 300"%3E%3Crect fill="%23e2e8f0" width="400" height="300"/%3E%3Ctext x="50%" y="50%" font-family="sans-serif" font-size="16" fill="%2394a3b8" dominant-baseline="middle" text-anchor="middle"%3EImage unavailable%3C/text%3E%3C/svg%3E';

export function ProductDetail() {
  const { slug } = useParams({ strict: false });
  const navigate = useNavigate();
  const { data, error } = useProduct(slug!);
  const add = useCart((s) => s.add);
  const openCart = useUi((s) => s.setCartOpen);
  const notify = useUi((s) => s.notify);
  const { toggle: toggleWishlist, has: isSaved } = useWishlist();
  const { data: me } = useMe();
  const [qty, setQty] = useState(1);
  const [inquireSending, setInquireSending] = useState(false);
  const [inquireStatus, setInquireStatus] = useState<string | null>(null);

  if (error) return (
    <div className="flex min-h-[400px] flex-col items-center justify-center gap-4">
      <p className="text-red-600 text-sm">Something went wrong loading this product.</p>
      <button onClick={() => window.location.reload()} className="rounded-xl bg-[#e5b93b] px-6 py-2 font-bold text-[#0b1320] hover:bg-[#d4a72c]">Try again</button>
    </div>
  );
  if (!data || !data.product) return <div className="flex min-h-[400px] items-center justify-center"><Spinner /></div>;

  const product = data.product ?? null;
  const related = (data.related ?? []).slice(0, 5);
  if (!product) return (
    <div className="flex min-h-[400px] flex-col items-center justify-center gap-4">
      <p className="text-slate-600 text-sm">Product not found.</p>
      <Link to="/products" className="rounded-xl bg-[#e5b93b] px-6 py-2 font-bold text-[#0b1320] hover:bg-[#d4a72c]">Back to Catalog</Link>
    </div>
  );

  const description =
    product.description && product.description.trim().length > 40
      ? product.description
      : 'Crafted for everyday durability and effortless style. Every piece is inspected and verified for 100% authenticity by the HBstudio team before dispatch across Nigeria.';

  const saved = isSaved(product.id);
  const soldOut = (product.stockCount ?? 10) <= 0;

  const images = product.media?.images ?? [];
  const hasMultiple = images.length > 1;

  const compareAt = product.compareAtKobo ?? null;
  const hasDiscount = compareAt != null && compareAt > product.priceKobo;
  const discount = hasDiscount
    ? Math.round(((compareAt - product.priceKobo) / compareAt) * 100)
    : null;

  const handleAddToCart = () => {
    if (soldOut) return;
    add(product);
    openCart(true);
    notify(`Added ${qty}x ${product.title} to cart`);
  };

  const handleBuyNow = () => {
    if (soldOut) return;
    if (!me) {
      navigate({ to: '/login', search: { redirect: `/checkout?mode=buy_now&productId=${product.slug}&qty=${qty}` } });
      return;
    }
    navigate({ to: '/checkout', search: { mode: 'buy_now', productId: product.slug, qty } });
  };

  const handleToggleWish = () => {
    const wasSaved = saved;
    toggleWishlist(product);
    notify(wasSaved ? 'Removed from wishlist' : 'Saved to wishlist');
  };

  const handleInquire = async () => {
    if (inquireSending) return;
    if (!me) {
      navigate({ to: '/login', search: { redirect: `/products/${product.slug}` } });
      return;
    }
    setInquireSending(true);
    setInquireStatus(null);
    try {
      const res = await api.account.messages.$post({
        json: {
          message: `I am interested in "${product.title}" (${product.slug}). Could you please share more details or availability?`,
          productId: product.id,
          productTitle: product.title,
          productSlug: product.slug,
          productImage: product.media?.images?.[0] ?? null,
          productPrice: String(product.priceKobo),
        },
      });
      if (!res.ok) throw new Error('Failed');
      setInquireStatus('Inquiry sent. We will get back to you soon.');
    } catch {
      setInquireStatus('Unable to send your inquiry. Please try again.');
    } finally {
      setInquireSending(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-6 pb-12">
      <nav className="flex items-center gap-2 mb-6">
        <Link to="/" className="text-xs text-slate-500 hover:text-[#e5b93b] transition-colors">Home</Link>
        <span className="text-xs text-slate-300">/</span>
        <Link to="/products" className="text-xs text-slate-500 hover:text-[#e5b93b] transition-colors">Catalog</Link>
        <span className="text-xs text-slate-300">/</span>
        <span className="text-xs font-semibold text-[#0b1320]">{product.title}</span>
        <Link to="/products" className="ml-auto text-xs text-[#e5b93b] hover:text-gold-hover transition-colors">
          ← Back to Catalog
        </Link>
      </nav>

      <div className="grid gap-8 lg:grid-cols-2">
        <div className="flex flex-col gap-4">
          <div className="aspect-square max-h-[480px] rounded-2xl border border-slate-200/80 overflow-hidden relative bg-slate-50">
            {hasMultiple && (
              <span className="absolute top-4 left-4 z-20 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#0b1320] text-white text-[10px] font-bold uppercase tracking-wider shadow-sm">
                {product.tags?.[0]?.toUpperCase() ?? 'LIMITED'}
              </span>
            )}
            <img
              src={images[0] ?? ''}
              alt={product.title}
              className="w-full h-full object-cover"
              onError={(e) => { (e.target as HTMLImageElement).src = PLACEHOLDER; }}
            />
            {hasMultiple && (
              <div className="mt-3 flex gap-2 overflow-x-auto pb-2">
                {images.map((img, i) => (
                  <button
                    key={i}
                    onClick={() => {}}
                    className="h-16 w-16 shrink-0 rounded-xl border border-slate-200 overflow-hidden hover:border-[#e5b93b] transition-colors"
                  >
                    <img src={img} alt={`${product.title} ${i + 1}`} className="w-full h-full object-cover" onError={(e) => { (e.target as HTMLImageElement).src = PLACEHOLDER; }} />
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-5">
          <p className="text-xs font-bold uppercase tracking-widest text-[#b47d11]">{product.brand}</p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0b1320] mt-0.5 leading-tight">{product.title}</h1>

          <div className="flex items-center gap-3 mt-2">
            {product.stockCount && product.stockCount > 0 && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border border-emerald-200 bg-emerald-50 text-emerald-700 text-xs font-semibold">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
                In Stock — Ready to Dispatch
              </span>
            )}
          </div>

          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-extrabold text-[#0b1320] whitespace-nowrap">{formatPrice(product.priceKobo)}</span>
            {hasDiscount && (
              <>
                <span className="text-lg line-through text-slate-400">{formatPrice(compareAt)}</span>
                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full border border-emerald-200 bg-emerald-50 text-emerald-700 text-[10px] font-bold">
                  -{discount}%
                </span>
              </>
            )}
          </div>

          <div className="border-t border-b border-slate-100 py-4 my-5 text-sm text-slate-600 leading-relaxed">
            {description}
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            <div className="inline-flex items-center gap-1 h-11 rounded-xl border border-slate-300">
              <button
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                disabled={qty <= 1 || soldOut}
                className="w-10 h-full flex items-center justify-center text-navy hover:bg-slate-50 disabled:opacity-30 disabled:cursor-not-allowed"
                aria-label="Decrease quantity"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="px-2 text-sm font-semibold text-navy">{qty}</span>
              <button
                onClick={() => setQty((q) => q + 1)}
                disabled={soldOut}
                className="w-10 h-full flex items-center justify-center text-navy hover:bg-slate-50 disabled:opacity-30 disabled:cursor-not-allowed"
                aria-label="Increase quantity"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
            <button
              onClick={handleAddToCart}
              disabled={soldOut}
              className={`flex-1 h-11 px-6 rounded-xl font-bold whitespace-nowrap flex items-center justify-center gap-2 transition-colors shadow-sm ${soldOut ? 'opacity-50 cursor-not-allowed' : 'bg-[#0b1320] text-white hover:bg-slate-800'}`}
            >
              <ShoppingCart className="h-4 w-4" />
              Add to Cart
            </button>
            <button
              onClick={handleBuyNow}
              disabled={soldOut}
              className={`h-11 px-6 rounded-xl font-extrabold whitespace-nowrap flex items-center justify-center gap-2 transition-colors shadow-sm ${soldOut ? 'opacity-50 cursor-not-allowed' : 'bg-[#e5b93b] text-[#0b1320] hover:bg-[#d4a72c]'}`}
            >
              Buy Now
            </button>
            <button
              onClick={handleToggleWish}
              className={`h-11 px-4 rounded-xl flex items-center justify-center gap-2 text-xs font-semibold whitespace-nowrap transition-colors border ${saved ? 'text-rose-600 hover:border-rose-400 border-rose-400/50' : 'border-slate-300 text-slate-600 hover:border-rose-400 hover:text-rose-600'}`}
            >
              <Heart className={`h-3.5 w-3.5 ${saved ? 'text-rose-600' : 'text-slate-600'}`} fill={saved ? '#dc2626' : 'none'} />
              {saved ? 'Saved' : 'Wishlist'}
            </button>
          </div>

          {inquireStatus && <p className="mt-3 text-sm text-center text-slate-600">{inquireStatus}</p>}
          <button
            onClick={handleInquire}
            disabled={inquireSending || !me || soldOut}
            className="mt-4 w-full h-11 rounded-xl border border-slate-200 flex items-center justify-center gap-2 text-sm font-semibold text-[#0b1320] transition-colors hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {inquireSending ? 'Sending…' : <><Mail className="h-4 w-4" /> Inquire About This Product</>}
          </button>

          <div className="grid grid-cols-3 gap-3 mt-6 pt-5 border-t border-slate-200/80">
            <div className="flex flex-col items-center gap-1">
              <ShieldCheck className="h-4 w-4 text-[#e5b93b]" />
              <span className="text-xs text-slate-600">100% Authenticated</span>
            </div>
            <div className="flex flex-col items-center gap-1">
              <Truck className="h-4 w-4 text-[#e5b93b]" />
              <span className="text-xs text-slate-600">Nationwide Delivery</span>
            </div>
            <div className="flex flex-col items-center gap-1">
              <RotateCcw className="h-4 w-4 text-[#e5b93b]" />
              <span className="text-xs text-slate-600">7-Day Easy Returns</span>
            </div>
          </div>

          {related.length > 0 && (
            <div className="mt-14 pt-6 border-t border-slate-200 flex items-center justify-center">
              <button
                onClick={() => navigate({ to: '/products', search: { brand: product.brand } })}
                className="inline-flex items-center gap-1.5 text-sm font-bold text-[#b47d11] hover:text-[#0b1320] transition-colors"
              >
                View Similar Products <span aria-hidden="true">→</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
