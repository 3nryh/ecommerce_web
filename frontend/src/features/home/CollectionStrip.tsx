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
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="mb-8 text-center">
          <p className="text-rise text-xs font-bold uppercase tracking-widest text-gold">Shop by category</p>
          <h2 className="text-rise text-3xl font-black text-white">Collections</h2>
          <p className="text-rise mt-2 text-sm text-white/70">Find your style across every category</p>
        </div>

        {/* Desktop: side-by-side split (1024px+) */}
        <div className="hidden lg:flex lg:gap-[12px] lg:grid-cols-[45%_1fr] lg:items-start">
          <a
            href="/products"
            onClick={(e) => {
              e.preventDefault();
              navigate({ to: '/products' });
            }}
            className="group relative overflow-hidden rounded-3xl bg-navy shadow-xl h-[420px] w-full"
          >
            <img
              src="https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=900&auto=format&fit=crop&q=80"
              alt="Shop all"
              className="absolute inset-0 w-full h-full object-cover opacity-40 transition-transform duration-700 group-hover:scale-110"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-navy via-navy/40 to-transparent" />
            <div className="relative z-10 flex flex-col justify-end h-full p-6 lg:p-8 text-white">
              <p className="text-rise text-[10px] lg:text-xs font-bold uppercase tracking-widest text-gold">Everything you need</p>
              <h3 className="text-rise mt-1 text-[20px] lg:text-3xl font-black">Shop All Collections</h3>
              <p className="text-rise mt-2 max-w-sm text-[10px] lg:text-sm text-white/80 leading-relaxed">
                Wears, jewelry, appliances, footwear and more — all in one place.
              </p>
              <span className="mt-3 lg:mt-4 inline-flex w-fit items-center gap-2 rounded-full bg-gold px-4 lg:px-6 py-2 lg:py-3 text-[10px] lg:text-sm font-bold text-navy transition group-hover:bg-gold-hover">
                Browse catalog →
              </span>
            </div>
          </a>

          <div className="grid grid-cols-3 grid-rows-2 gap-[12px] h-[420px] w-full">
            {collections.map((c) => (
              <a
                key={c.slug}
                onClick={(e) => {
                  e.preventDefault();
                  navigate({ to: '/products', search: { collection: c.slug } });
                }}
                className="group block relative overflow-hidden rounded-2xl shadow-md h-full w-full"
              >
                <div className="h-full w-full overflow-hidden bg-slate-800">
                  {c.image ? (
                    <img
                      src={c.image}
                      alt={c.name}
                      className="absolute inset-0 w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  ) : (
                    <div className="absolute inset-0 w-full h-full bg-slate-800 flex items-center justify-center">
                      <span className="text-slate-400 text-sm font-medium">{c.name}</span>
                    </div>
                  )}
                </div>
                <div className="absolute bottom-0 inset-x-0 h-16 bg-gradient-to-t from-black/60 to-transparent pointer-events-none" />
                <p className="absolute bottom-2 inset-x-0 text-center text-rise text-white text-xs sm:text-sm font-medium leading-none">{c.name}</p>
              </a>
            ))}
          </div>
        </div>

        {/* Tablet & Mobile: stacked layout (<1024px) */}
        <div className="lg:hidden">
          <a
            href="/products"
            onClick={(e) => {
              e.preventDefault();
              navigate({ to: '/products' });
            }}
            className="group relative overflow-hidden rounded-3xl bg-navy shadow-xl h-[260px] w-full"
          >
            <img
              src="https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=900&auto=format&fit=crop&q=80"
              alt="Shop all"
              className="absolute inset-0 w-full h-full object-cover opacity-40 transition-transform duration-700 group-hover:scale-110"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-navy via-navy/40 to-transparent" />
            <div className="relative z-10 flex flex-col justify-end h-full p-4 sm:p-5 text-white">
              <p className="text-rise text-[10px] font-bold uppercase tracking-widest text-gold">Everything you need</p>
              <h3 className="text-rise mt-1 text-[18px] font-black">Shop All Collections</h3>
              <p className="text-rise mt-1 max-w-[300px] text-[11px] text-white/80 leading-relaxed">
                Wears, jewelry, appliances, footwear and more — all in one place.
              </p>
              <span className="mt-2 inline-flex w-fit items-center gap-2 rounded-full bg-gold px-4 py-2 text-[10px] font-bold text-navy transition group-hover:bg-gold-hover">
                Browse catalog →
              </span>
            </div>
          </a>

          <div className="grid grid-cols-2 grid-rows-3 gap-[10px] mt-6 w-full">
            {collections.map((c) => (
              <a
                key={c.slug}
                onClick={(e) => {
                  e.preventDefault();
                  navigate({ to: '/products', search: { collection: c.slug } });
                }}
                className="group block relative overflow-hidden rounded-2xl shadow-md aspect-square h-full w-full"
              >
                <div className="h-full w-full overflow-hidden bg-slate-800">
                  {c.image ? (
                    <img
                      src={c.image}
                      alt={c.name}
                      className="absolute inset-0 w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  ) : (
                    <div className="absolute inset-0 w-full h-full bg-slate-800 flex items-center justify-center">
                      <span className="text-slate-400 text-sm font-medium">{c.name}</span>
                    </div>
                  )}
                </div>
                <div className="absolute bottom-0 inset-x-0 h-16 bg-gradient-to-t from-black/60 to-transparent pointer-events-none" />
                <p className="absolute bottom-2 inset-x-0 text-center text-rise text-white text-sm font-medium leading-none">{c.name}</p>
              </a>
            ))}
          </div>
        </div>

        <a
          href="/products"
          className="group mt-8 flex items-center justify-between rounded-3xl bg-gradient-to-r from-gold to-amber-400 px-6 sm:px-8 py-4 sm:py-6 shadow-lg transition-all hover:-translate-y-1 hover:shadow-xl"
        >
          <div>
            <p className="text-rise text-xs font-bold uppercase tracking-widest text-navy/70">Not finding what you need?</p>
            <h3 className="text-rise text-lg font-black text-navy">Explore the full catalog</h3>
            <p className="text-rise text-xs sm:text-sm text-navy/80">Hundreds of products across every category, all in one place.</p>
          </div>
          <span className="text-3xl sm:text-4xl font-black text-navy transition-transform group-hover:translate-x-2">→</span>
        </a>
      </div>
    </section>
  );
};
