import { db, pool } from './client';
import { products } from './schema';

const img = (id: string) => [`https://images.unsplash.com/photo-${id}?w=800&auto=format&fit=crop&q=80`];
const rows: [string, string, string, number, string][] = [
  ['Apex Automatic', 'Apex', 'Hot', 85000, '1524592094714-0f0654e20314'],
  ['Vanguard Steel', 'Vanguard', 'Classic', 65000, '1522312346375-d1a52e2b99b3'],
  ['Nocturne Black', 'Nocturne', 'Exclusive', 120000, '1619134778706-7015533a6150'],
  ['Heritage Leather', 'Heritage', 'Limited', 95000, '1508685096489-7aacd43bd3b1'],
];

await db
  .insert(products)
  .values(
    rows.map(([name, brand, tag, naira, photo]) => ({
      name,
      brand,
      slug: name.toLowerCase().replaceAll(' ', '-'),
      tags: [tag],
      priceKobo: naira * 100,
      description: `Sample ${brand} watch.`,
      stock: 10,
      images: img(photo),
    })),
  )
  .onConflictDoNothing();

console.log('Seeded sample products');
await pool.end();
