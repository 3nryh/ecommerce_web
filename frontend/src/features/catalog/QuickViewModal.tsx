import { useEffect, useState } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { useMe } from '../../hooks/useMe';
import { ArrowRight, ChevronLeft, ChevronRight, Heart, Play, Share2, Star, X } from 'lucide-react';
import type { Product } from '../../lib/api';
import { formatPrice } from '../../lib/format';
import { useUi } from '../../store/ui';
import { useWishlist } from '../../store/wishlist';

const TRUST = ['Nationwide Delivery', '100% Authenticated', 'Secure Payment', '7-Day Easy Returns'];

const PLACEHOLDER = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="400" height="300" viewBox="0 0 400 300"%3E%3Crect fill="%23e2e8f0" width="400" height="300"/%3E%3Ctext x="50%" y="50%" font-family="sans-serif" font-size="16" fill="%2394a3b8" dominant-baseline="middle" text-anchor="middle"%3EImage unavailable%3C/text%3E%3C/svg%3E';

export function QuickViewModal({ product, onClose }: { product: Product; onClose: () => void }) {
  const notify = useUi((s) => s.notify);
  const { toggle: toggleWishlist, has: isSaved } = useWishlist();
  const { data: me } = useMe();
  const navigate = useNavigate();
  const media: { type: 'image' | 'video'; src: string }[] = [];
  (product.media?.images ?? []).forEach((src) => media.push({ type: 'image', src }));
  (product.media?.videos ?? []).forEach((src) => media.push({ type: 'video', src }));
  if (media.length === 0 && (product.media as { imageUrl?: string })?.imageUrl) media.push({ type: 'image', src: (product.media as { imageUrl?: string }).imageUrl as string });
  const [active, setActive] = useState(0);
  const saved = isSaved(product.id);
  const rating = product.ratingAvg ?? 0;
  const actual = product.compareAtKobo ?? null;
  const selling = product.priceKobo;
  let pct: number | null = null;
  let badge: 'drop' | 'rise' | null = null;
  if (actual && actual > 0 && actual !== selling) {
    pct = Math.round(((selling - actual) / actual) * 100);
    badge = selling < actual ? 'drop' : 'rise';
  }
  const current = media[active] ?? media[0];

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  const share = async () => {
    const url = `${window.location.origin}/products/${product.slug}`;
    try { await navigator.clipboard.writeText(url); notify('Link copied!'); } catch { notify('Link copied!'); }
  };

  const relatedNav = () => {
    onClose();
    const p = product as unknown as { collection?: string; collectionSlug?: string };
    const collection = p.collection ?? p.collectionSlug;
    const brand = product.brand;
    if (collection) navigate({ to: '/products', search: { collection } });
    else if (brand) navigate({ to: '/products', search: { brand } });
    else navigate({ to: '/products' });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4" onClick={onClose}>
      <div className="max-w-4xl w-full bg-white rounded-3xl shadow-2xl overflow-hidden" onClick={(e) => e.stopPropagation()}>
        <div className="grid md:grid-cols-2 gap-0">
          <div className="p-4">
            <div className="relative aspect-square rounded-2xl bg-slate-50 border border-slate-200 overflow-hidden">
              {current?.type === 'video' ? (
                <video controls autoPlay muted playsInline className="w-full h-full object-cover" src={current.src} />
              ) : (
                <img src={current?.src} alt={product.title} className="w-full h-full object-cover" onError={(e) => { (e.target as HTMLImageElement).src = PLACEHOLDER; }} />
              )}
              {product.tags?.[0] && (
                <span className="absolute top-3 left-3 z-20 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider shadow-sm bg-amber-400 text-slate-950">
                  {product.tags[0].toUpperCase()}
                </span>
              )}
              {media.length > 1 && (
                <>
                  <button onClick={() => setActive((a) => (a - 1 + media.length) % media.length)} className="absolute left-2 top-1/2 -translate-y-1/2 rounded-full bg-white/90 p-1.5 shadow"><ChevronLeft className="h-4 w-4" /></button>
                  <button onClick={() => setActive((a) => (a + 1) % media.length)} className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-white/90 p-1.5 shadow"><ChevronRight className="h-4 w-4" /></button>
                </>
              )}
            </div>
            <div className="mt-3 flex gap-2 overflow-x-auto">
              {media.map((m, i) => (
                <button key={i} onClick={() => setActive(i)} className={`relative w-14 h-14 rounded-xl border-2 overflow-hidden shrink-0 ${i === active ? 'border-[#e5b93b]' : 'border-slate-200'}`}>
                  {m.type === 'video' ? (
                    <div className="w-full h-full bg-slate-900 flex items-center justify-center">
                      <Play className="h-5 w-5 text-white" />
                    </div>
                  ) : (
                    <img src={m.src} alt="" className="w-full h-full object-cover" onError={(e) => { (e.target as HTMLImageElement).src = PLACEHOLDER; }} />
                  )}
                </button>
              ))}
            </div>
          </div>
          <div className="p-6 flex flex-col">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-widest text-[#b47d11]">{product.brand}</span>
              <div className="flex items-center gap-2">
                <button onClick={share} className="p-1.5 rounded-full hover:bg-slate-100" aria-label="Share"><Share2 className="h-4 w-4 text-slate-600" /></button>
                <button onClick={onClose} className="p-1.5 rounded-full hover:bg-slate-100" aria-label="Close"><X className="h-4 w-4 text-slate-600" /></button>
              </div>
            </div>
            <h2 className="mt-2 text-2xl font-extrabold text-[#0b1320]">{product.title}</h2>
            <div className="mt-2 flex items-center gap-2">
              {[1, 2, 3, 4, 5].map(() => <Star key="star" className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />)}
              <span className="text-xs text-slate-500">{rating.toFixed(1)}</span>
              <span className="ml-2 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 text-[10px] font-bold">In Stock</span>
              {badge && pct !== null && (
                <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold border ${badge === 'drop' ? 'bg-red-50 text-red-600 border-red-200' : 'bg-emerald-50 text-emerald-700 border-emerald-200'}`}>
                  {badge === 'drop' ? `-${Math.abs(pct)}%` : `+${Math.abs(pct)}%`}
                </span>
              )}
            </div>
            <div className="mt-4 flex items-center gap-3 flex-wrap">
              <span className="text-2xl font-extrabold text-[#0b1320]">{formatPrice(selling)}</span>
              {actual && actual > selling && (
                <span className="text-sm text-slate-400 line-through">{formatPrice(actual)}</span>
              )}
              <button className="whitespace-nowrap rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-bold text-[#0b1320] hover:bg-slate-50">+ Add to Cart</button>
              <button
                onClick={() => {
                  if (!me) {
                    navigate({ to: '/login', search: { redirect: `/checkout?mode=buy_now&productId=${product.id}&qty=1` } });
                    onClose();
                    return;
                  }
                  onClose();
                  navigate({ to: '/checkout', search: { mode: 'buy_now', productId: product.id, qty: 1 } });
                }}
                className="whitespace-nowrap rounded-lg bg-[#e5b93b] px-3 py-1.5 text-xs font-bold text-[#0b1320] hover:bg-[#b38910]"
              >
                Buy Now
              </button>
              <button onClick={() => { toggleWishlist(product); notify(saved ? 'Removed from wishlist' : 'Saved to wishlist'); }} className={`p-1.5 rounded-full ${saved ? 'text-rose-500' : 'text-slate-600'}`} aria-label="Wishlist">
                <Heart className="h-4 w-4" fill={saved ? 'rose-500' : 'none'} />
              </button>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2">
              {TRUST.map((t) => (
                <div key={t} className="bg-slate-50 border border-slate-200/70 rounded-xl p-2.5 text-xs text-slate-600">{t}</div>
              ))}
            </div>
            <div className="mt-4 flex items-center justify-between border-b border-slate-200 pb-2 mb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-[#0b1320]">Description</span>
              <button onClick={relatedNav} className="text-xs font-bold text-[#b47d11] hover:text-[#0b1320] inline-flex items-center gap-1 transition-colors">
                View Related Products <ArrowRight className="h-3 w-3" />
              </button>
            </div>
            <div className="whitespace-pre-line text-sm text-slate-600 leading-relaxed max-h-44 overflow-y-auto pr-1">
              {product.description || 'No description available.'}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
