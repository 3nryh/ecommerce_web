const categories = [
  { label: 'Wears', slug: 'wears', photo: '1521577668184-7a0d88a7379f' },
  { label: 'Jewelry', slug: 'jewelry', photo: '1515562138970-1439250c2c06' },
  { label: 'Appliances', slug: 'appliances', photo: '1556909114-f6e7ad7d3136' },
  { label: 'Footwear', slug: 'footwear', photo: '1542291026-7eec264c27ff' },
  { label: 'Bags', slug: 'bags', photo: '1553062407-98eeb64c6a62' },
  { label: 'Electronics', slug: 'electronics', photo: '1505740420928-5e560c06d30e' },
  { label: 'Accessories', slug: 'accessories', photo: '1596687052775-47054c7a509f' },
];

export const CollectionStrip = () => (
  <section className="mx-auto max-w-6xl px-5 py-16">
    <div className="mb-8 flex items-end justify-between">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-gold">Shop by category</p>
        <h2 className="text-2xl font-black text-navy">Collections</h2>
      </div>
      <a href="/products" className="text-sm font-bold text-navy hover:text-gold">View all →</a>
    </div>
    <div className="flex gap-4 overflow-x-auto pb-2 snap-x snap-mandatory">
      {categories.map((c) => (
        <a
          key={c.slug}
          href={`/products?collection=${c.slug}`}
          className="group relative shrink-0 snap-start overflow-hidden rounded-2xl bg-white shadow-md transition hover:-translate-y-1 hover:shadow-xl"
          style={{ width: 'clamp(160px, 22vw, 240px)' }}
        >
          <div className="aspect-[4/5] overflow-hidden">
            <img
              src={`https://images.unsplash.com/photo-${c.photo}?w=500&auto=format&fit=crop&q=80`}
              alt={c.label}
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
            />
          </div>
          <div className="absolute inset-0 bg-gradient-to-t from-navy/75 via-transparent to-transparent" />
          <figcaption className="absolute bottom-4 left-0 right-0 text-center text-base font-bold text-white drop-shadow">
            {c.label}
          </figcaption>
        </a>
      ))}
      <a
        href="/products"
        className="group flex shrink-0 snap-start items-center justify-center rounded-2xl bg-navy text-white shadow-md transition hover:-translate-y-1 hover:shadow-xl"
        style={{ width: 'clamp(160px, 22vw, 240px)', aspectRatio: '4/5' }}
      >
        <div className="text-center">
          <div className="text-4xl font-black text-gold">→</div>
          <p className="mt-2 text-sm font-bold">Explore all</p>
          <p className="text-xs text-white/70">View catalog</p>
        </div>
      </a>
    </div>
  </section>
);
