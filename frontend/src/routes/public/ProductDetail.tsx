import { Link, useNavigate, useParams } from '@tanstack/react-router';
import { Plus, Minus, Heart, ShieldCheck, Truck, RotateCcw, ShoppingCart, Mail, X } from 'lucide-react';
import { useState, useEffect } from 'react';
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
  const [inquireOpen, setInquireOpen] = useState(false);
  const [inquireText, setInquireText] = useState('');
  const [inquireSending, setInquireSending] = useState(false);
  const [inquireStatus, setInquireStatus] = useState<string | null>(null);
  const [inquireThreadId, setInquireThreadId] = useState<string | null>(null);

  useEffect(() => {
    if (me && typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('inquire') === 'true') {
      setInquireOpen(true);
    }
  }, [me]);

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
  const hasMarket = compareAt != null && compareAt > 0;
  const pct = hasMarket ? Math.round(((product.priceKobo - compareAt!) / compareAt!) * 100) : 0;
  const hasDiscount = pct < 0;
  const discount = Math.abs(pct);
  const savings = hasDiscount ? compareAt! - product.priceKobo : 0;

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

  const openInquire = () => {
    if (!me) {
      navigate({ to: '/login', search: { redirect: `/products/${product.slug}?inquire=true` } });
      return;
    }
    setInquireOpen(true);
  };

  const handleSendInquiry = async () => {
    if (!inquireText.trim()) return;
    setInquireSending(true);
    setInquireStatus(null);
    try {
      const res = await api.account.messages.$post({
        json: {
          message: inquireText.trim(),
          productId: product.id,
          productTitle: product.title,
          productSlug: product.slug,
          productImage: product.media?.images?.[0] ?? null,
          productPrice: String(product.priceKobo),
        },
      });
      if (!res.ok) throw new Error('Failed');
      const data = (await res.json()) as { threadId: string };
      setInquireThreadId(data.threadId);
      setInquireOpen(false);
      setInquireText('');
      setInquireStatus('Inquiry sent! You can view replies in My Account → Messages.');
      notify('Inquiry sent!');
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
                <span className="text-lg line-through text-slate-400">{formatPrice(compareAt!)}</span>
                <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full border text-[10px] font-bold ${pct < 0 ? 'border-red-200 bg-red-50 text-red-700' : 'border-emerald-200 bg-emerald-50 text-emerald-700'}`}>
                  {pct > 0 ? '+' : ''}{pct}%
                </span>
                <span className="ml-1 text-xs font-bold whitespace-nowrap text-emerald-600">
                  You save {formatPrice(savings)}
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

          {inquireStatus && <p className="mt-3 text-sm text-center text-slate-600">{inquireStatus} {inquireThreadId && <><Link to="/account/messages" className="ml-1 font-bold text-[#b47d11] underline">View Conversation</Link></>}</p>}
          <button
            onClick={openInquire}
            disabled={!me || soldOut}
            className="mt-4 w-full h-11 rounded-xl border border-slate-200 flex items-center justify-center gap-2 text-sm font-semibold text-[#0b1320] transition-colors hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Mail className="h-4 w-4" /> Inquire About This Product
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

      {inquireOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm" onClick={() => setInquireOpen(false)}>
          <div role="dialog" aria-modal="true" aria-label="Inquire About This Product" className="w-full max-w-md rounded-2xl bg-white shadow-2xl overflow-hidden" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <h2 className="font-bold text-[#0b1320]">Inquire About This Product</h2>
              <button onClick={() => setInquireOpen(false)} className="p-1 hover:bg-slate-100 rounded-full"><X className="h-4 w-4 text-slate-500" /></button>
            </div>
            <div className="p-5 space-y-4">
              <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
                <img src={product.media?.images?.[0] ?? PLACEHOLDER} alt={product.title} className="h-12 w-12 rounded-lg object-cover" onError={(e) => { (e.target as HTMLImageElement).src = PLACEHOLDER; }} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold text-[#0b1320]">{product.title}</p>
                  <p className="text-xs text-slate-600">{formatPrice(product.priceKobo)}</p>
                  <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-[#e5b93b]/15 border border-[#e5b93b]/40 px-2 py-0.5 text-[10px] font-bold text-[#b47d11]">Product Inquiry</span>
                </div>
              </div>
              <textarea
                autoFocus
                value={inquireText}
                onChange={(e) => setInquireText(e.target.value)}
                rows={4}
                placeholder="Ask about sizing, delivery, availability, or customization..."
                className="w-full rounded-xl border border-slate-200 p-3 text-sm focus:border-[#e5b93b] focus:outline-none"
              />
              <button
                onClick={handleSendInquiry}
                disabled={inquireSending || !inquireText.trim()}
                className="w-full h-11 rounded-xl bg-[#0b1320] text-white font-bold flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {inquireSending ? 'Sending…' : 'Send Inquiry'}
              </button>
              {inquireStatus && <p className="text-sm text-center text-slate-600">{inquireStatus}</p>}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
