import { useEffect, useState } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { api } from '../../lib/api';

type PublicCollection = {
  id: string;
  name: string;
  slug: string;
  productCount: number;
  image: string | null;
};

export const CollectionStrip = () => {
  const navigate = useNavigate();
  const [collections, setCollections] = useState<PublicCollection[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await api.collections.$get();
        if (res.ok) {
          const data = (await res.json()) as PublicCollection[];
          if (!cancelled) setCollections(data.slice(0, 6));
        }
      } catch {
        // ignore
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  if (loading) return null;

  return (
    <section className="w-full bg-navy py-16">
      <div className="mx-auto max-w-6xl px-5">
        <div className="mb-8 text-center">
          <p className="text-xs font-bold uppercase tracking-widest text-gold">Shop by category</p>
          <h2 className="text-3xl font-black text-white">Collections</h2>
          <p className="mt-2 text-sm text-white/70">Find your style across every category</p>
        </div>

        <div className="grid gap-6 sm:grid-cols-2">
          <a
            href="/products"
            onClick={(e) => {
              e.preventDefault();
              navigate({ to: '/products' });
            }}
            className="group relative overflow-hidden rounded-3xl bg-navy shadow-xl flex flex-col min-h-[420px] sm:min-h-[520px]"
          >
            <img
              src="https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=900&auto=format&fit=crop&q=80"
              alt="Shop all"
              className="absolute inset-0 h-full w-full object-cover opacity-40 transition-transform duration-700 group-hover:scale-110"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-navy via-navy/40 to-transparent" />
            <div className="relative flex h-full flex-col justify-end p-6 sm:p-8 text-white">
              <p className="text-xs font-bold uppercase tracking-widest text-gold">Everything you need</p>
              <h3 className="mt-2 text-3xl sm:text-4xl font-black">Shop All Collections</h3>
              <p className="mt-3 max-w-sm text-sm sm:text-base text-white/80">
                Wears, jewelry, appliances, footwear and more — all in one place.
              </p>
              <span className="mt-4 sm:mt-6 inline-flex w-fit items-center gap-2 rounded-full bg-gold px-6 py-3 text-sm font-bold text-navy transition group-hover:bg-gold-hover">
                Browse catalog →
              </span>
            </div>
          </a>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {collections.map((c) => (
              <a
                key={c.slug}
                onClick={(e) => {
                  e.preventDefault();
                  navigate({ to: '/products', search: { collection: c.slug } });
                }}
                className="group relative overflow-hidden rounded-2xl bg-white shadow-md transition hover:-translate-y-1 hover:shadow-xl cursor-pointer"
              >
                <div className="h-16 overflow-hidden">
                  {c.image ? (
                    <img
                      src={c.image}
                      alt={c.name}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  ) : (
                    <div className="h-full w-full bg-slate-100 flex items-center justify-center">
                      <span className="text-slate-400 text-xs">{c.name}</span>
                    </div>
                  )}
                  <span className="absolute top-1 right-1 z-10 flex items-center gap-1 px-2 py-0.5 rounded-full bg-navy/90 backdrop-blur-sm border border-navy/30 text-[9px] font-bold text-white drop-shadow">
                    {c.productCount} products
                  </span>
                </div>
                <div className="absolute inset-0 bg-gradient-to-t from-navy/70 via-transparent to-transparent" />
                <div className="absolute bottom-2 left-0 right-0 p-1">
                  <p className="text-[9px] font-bold text-white drop-shadow leading-none">{c.name}</p>
                </div>
              </a>
            ))}
          </div>
        </div>

        <a
          href="/products"
          className="group mt-8 flex items-center justify-between rounded-3xl bg-gradient-to-r from-gold to-amber-400 px-8 py-6 shadow-lg transition-all hover:-translate-y-1 hover:shadow-xl"
        >
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-navy/70">Not finding what you need?</p>
            <h3 className="text-xl font-black text-navy">Explore the full catalog</h3>
            <p className="text-sm text-navy/80">Hundreds of products across every category, all in one place.</p>
          </div>
          <span className="text-4xl font-black text-navy transition-transform group-hover:translate-x-2">→</span>
        </a>
      </div>
    </section>
  );
};
