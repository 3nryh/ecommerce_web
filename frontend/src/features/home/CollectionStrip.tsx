const items = [
  ['Watches', '1524592094714-0f0654e20314'],
  ['Shoes', '1588802580366-2255d95b7e2e'],
  ['Bags', '1603424296949-461c0d3b1f09'],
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