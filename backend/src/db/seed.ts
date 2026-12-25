import { db, pool } from './client';
import { collections as collectionsTable, products } from './schema';

const images = (id: string) => `https://images.unsplash.com/photo-${id}?w=800&auto=format&fit=crop&q=80`;

const rows = [
  {
    name: 'Apex Automatic',
    slug: 'apex-automatic',
    brand: 'Apex',
    tags: ['Hot'],
    price: 85000,
    photo: '1524592094714-0f0654e20314',
    collection: 'everyday',
  },
  {
    name: 'Vanguard Steel',
    slug: 'vanguard-steel',
    brand: 'Vanguard',
    tags: ['Classic'],
    price: 65000,
    photo: '1522312346375-d1a52e2b99b3',
    collection: 'classics',
  },
  {
    name: 'Nocturne Black',
    slug: 'nocturne-black',
    brand: 'Nocturne',
    tags: ['Exclusive'],
    price: 120000,
    photo: '1619134778706-7015533a6150',
    collection: 'limited',
  },
  {
    name: 'Heritage Leather',
    slug: 'heritage-leather',
    brand: 'Heritage',
    tags: ['Limited'],
    price: 95000,
    photo: '1508685096489-7aacd43bd3b1',
    collection: 'limited',
  },
];

const seedCollections = [
  { slug: 'everyday', name: 'Everyday', description: 'Reliable watches for daily wear.', sortOrder: 0 },
  { slug: 'classics', name: 'Classics', description: 'Timeless pieces with a story.', sortOrder: 1 },
  { slug: 'limited', name: 'Limited', description: 'Small runs and exclusive editions.', sortOrder: 2 },
];

await db.insert(collectionsTable).values(seedCollections).onConflictDoNothing();
const saved = await db.select().from(collectionsTable);

await db
  .insert(products)
  .values(
    rows.map((row) => {
      const collection = saved.find((c) => c.slug === row.collection);
      return {
        title: row.name,
        slug: row.slug,
        brand: row.brand,
        description: `Sample ${row.brand} watch.`,
        tags: row.tags,
        media: { images: [images(row.photo)], videos: [] },
        priceKobo: row.price * 100,
        stockCount: 10,
        collectionId: collection?.id ?? null,
        isActive: true,
        isFeatured: row.slug === 'apex-automatic',
      };
    }),
  )
  .onConflictDoNothing();

console.log('Seeded sample collections and products');
await pool.end();