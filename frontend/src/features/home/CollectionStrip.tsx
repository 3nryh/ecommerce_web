const items = [
  ['Apex', '1524592094714-0f0654e20314'],
  ['Vanguard', '1522312346375-d1a52e2b99b3'],
  ['Nocturne', '1619134778706-7015533a6150'],
  ['Heritage', '1508685096489-7aacd43bd3b1'],
  ['Ocean', '1547996160-81dfa63595aa'],
  ['Phantom', '1539874754764-5a96559165b0'],
  ['Classic', '1614164185128-e4ec99c436d7'],
  ['Diver', '1523170335258-f5ed11844a49'],
];

export const CollectionStrip = () => (
  <section className="overflow-hidden border-y border-[#e8e4dc] py-16">
    <h2 className="mb-8 text-center text-xl font-black text-[#333a4a]">Every Detail Matters</h2>
    <div className="strip flex w-max gap-6">
      {[...items, ...items, ...items].map(([label, id], i) => (
        <figure key={i} className="text-center">
          <img src={`https://images.unsplash.com/photo-${id}?w=500&auto=format&fit=crop&q=80`} alt={label} className="h-44 w-44 rounded-full object-cover shadow-xl" />
          <figcaption className="mt-3 text-xs font-bold uppercase text-gray-400">{label}</figcaption>
        </figure>
      ))}
    </div>
  </section>
);
