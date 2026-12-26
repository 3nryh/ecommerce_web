const items = [
  ['Wears', '1521577668184-7a0d88a7379f'],
  ['Jewelry', '1515562138970-1439250c2c06'],
  ['Appliances', '1556909114-f6e7ad7d3136'],
  ['Footwear', '1542291026-7eec264c27ff'],
  ['Bags', '1553062407-98eeb64c6a62'],
  ['Electronics', '1505740420928-5e560c06d30e'],
  ['Accessories', '1596687052775-47054c7a509f'],
];

export const CollectionStrip = () => (
  <section className="overflow-hidden bg-gradient-to-r from-navy to-blue-900 py-16">
    <h2 className="mb-8 text-center text-xl font-black text-white">Collections</h2>
    <div className="strip flex w-max gap-6">
      {[...items, ...items, ...items].map(([label, id], i) => (
        <figure key={i} className="text-center">
          <img src={`https://images.unsplash.com/photo-${id}?w=500&auto=format&fit=crop&q=80`} alt={label} className="h-44 w-44 rounded-full object-cover shadow-xl border-2 border-blue-300/30" />
          <figcaption className="mt-3 text-xs font-bold uppercase text-white/80">{label}</figcaption>
        </figure>
      ))}
    </div>
  </section>
);