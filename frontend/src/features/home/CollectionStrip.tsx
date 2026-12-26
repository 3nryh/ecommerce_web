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
    <div className="mb-8 text-center">
      <p className="text-xs font-bold uppercase tracking-widest text-gold">Shop by category</p>
      <h2 className="text-2xl font-black text-navy">Collections</h2>
    </div>
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-7">
      {categories.map((c) => (
        <a
          key={c.slug}
          href={`/products?collection=${c.slug}`}
          className="group relative overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
        >
          <div className="aspect-square overflow-hidden">
            <img
              src={`https://images.unsplash.com/photo-${c.photo}?w=400&auto=format&fit=crop&q=80`}
              alt={c.label}
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
            />
          </div>
          <div className="absolute inset-0 bg-gradient-to-t from-navy/70 via-transparent to-transparent" />
          <figcaption className="absolute bottom-3 left-0 right-0 text-center text-sm font-bold text-white drop-shadow">
            {c.label}
          </figcaption>
        </a>
      ))}
    </div>
  </section>
);
