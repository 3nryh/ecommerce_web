const categories = [
  { label: 'Wears & Accessories', slug: 'wears', photo: '1521577668184-7a0d88a7379f', desc: 'Clothing & extras' },
  { label: 'Jewelry', slug: 'jewelry', photo: '1515562138970-1439250c2c06', desc: 'Rings, chains & more' },
  { label: 'Appliances', slug: 'appliances', photo: '1556909114-f6e7ad7d3136', desc: 'Home & kitchen' },
  { label: 'Footwear', slug: 'footwear', photo: '1542291026-7eec264c27ff', desc: 'Shoes & sandals' },
  { label: 'Bags', slug: 'bags', photo: '1553062407-98eeb64c6a62', desc: 'Handbags & luggage' },
  { label: 'Electronics', slug: 'electronics', photo: '1505740420928-5e560c06d30e', desc: 'Gadgets & tech' },
  { label: 'Beauty', slug: 'accessories', photo: '1596687052775-47054c7a509f', desc: 'Care & cosmetics' },
  { label: 'Sports', slug: 'footwear', photo: '1517836357463-d25dfeac3438', desc: 'Active & fitness' },
  { label: 'Home & Living', slug: 'appliances', photo: '1556909114-f6e7ad7d3136', desc: 'Decor & living' },
];

export const CollectionStrip = () => (
  <section className="mx-auto max-w-6xl px-5 py-16">
    <div className="mb-8 text-center">
      <p className="text-xs font-bold uppercase tracking-widest text-gold">Shop by category</p>
      <h2 className="text-3xl font-black text-navy">Collections</h2>
      <p className="mt-2 text-sm text-gray-500">Find your style across every category</p>
    </div>

    {/* Two-section vertical split */}
    <div className="grid gap-6 md:grid-cols-2">
      {/* Left: featured big tile */}
      <a
        href="/products"
        className="group relative overflow-hidden rounded-3xl bg-navy shadow-xl"
        style={{ minHeight: '420px' }}
      >
        <img
          src="https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=900&auto=format&fit=crop&q=80"
          alt="Shop all"
          className="absolute inset-0 h-full w-full object-cover opacity-40 transition-transform duration-700 group-hover:scale-110"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-navy via-navy/40 to-transparent" />
        <div className="relative flex h-full flex-col justify-end p-8 text-white">
          <p className="text-xs font-bold uppercase tracking-widest text-gold">Everything you need</p>
          <h3 className="mt-2 text-4xl font-black">Shop All Collections</h3>
          <p className="mt-3 max-w-sm text-sm text-white/80">
            Wears, jewelry, appliances, footwear and more — all in one place.
          </p>
          <span className="mt-6 inline-flex w-fit items-center gap-2 rounded-full bg-gold px-6 py-3 text-sm font-bold text-navy transition group-hover:bg-gold-hover">
            Browse catalog →
          </span>
        </div>
      </a>

      {/* Right: 3x3 category grid */}
      <div className="grid grid-cols-3 gap-3">
        {categories.map((c) => (
          <a
            key={c.label}
            href={`/products?collection=${c.slug}`}
            className="group relative overflow-hidden rounded-2xl bg-white shadow-md transition hover:-translate-y-1 hover:shadow-xl"
          >
            <div className="aspect-square overflow-hidden">
              <img
                src={`https://images.unsplash.com/photo-${c.photo}?w=400&auto=format&fit=crop&q=80`}
                alt={c.label}
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
              />
            </div>
            <div className="absolute inset-0 bg-gradient-to-t from-navy/70 via-transparent to-transparent" />
            <div className="absolute bottom-2 left-0 right-0 text-center">
              <p className="text-xs font-bold text-white drop-shadow">{c.label}</p>
            </div>
          </a>
        ))}
      </div>
    </div>

    {/* Bottom: enticing CTA plane */}
    <a
      href="/products"
      className="group mt-8 flex items-center justify-between rounded-3xl bg-gradient-to-r from-gold to-amber-400 px-8 py-6 shadow-lg transition hover:shadow-xl"
    >
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-navy/70">Not finding what you need?</p>
        <h3 className="text-xl font-black text-navy">Explore the full catalog</h3>
        <p className="text-sm text-navy/80">Hundreds of products across every category, all in one place.</p>
      </div>
      <span className="text-4xl font-black text-navy transition-transform group-hover:translate-x-2">→</span>
    </a>
  </section>
);
