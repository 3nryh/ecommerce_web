import { hashPassword } from 'better-auth/crypto';
import { db, pool } from './client';
import { collections as collectionsTable, products, user, account } from './schema';

const images = (id: string) => `https://images.unsplash.com/photo-${id}?w=800&auto=format&fit=crop&q=80`;

const rows = [
  {
    title: 'Apex Automatic',
    slug: 'apex-automatic',
    brand: 'Apex',
    tags: ['Hot'],
    price: 85000,
    photo: '1524592094714-0f0654e20314',
    collection: 'everyday',
  },
  {
    title: 'Vanguard Steel',
    slug: 'vanguard-steel',
    brand: 'Vanguard',
    tags: ['Classic'],
    price: 65000,
    photo: '1522312346375-d1a52e2b99b3',
    collection: 'classics',
  },
  {
    title: 'Nocturne Black',
    slug: 'nocturne-black',
    brand: 'Nocturne',
    tags: ['Exclusive'],
    price: 120000,
    photo: '1619134778706-7015533a6150',
    collection: 'limited',
  },
  {
    title: 'Heritage Leather',
    slug: 'heritage-leather',
    brand: 'Heritage',
    tags: ['Limited'],
    price: 95000,
    photo: '1508685096489-7aacd43bd3b1',
    collection: 'limited',
  },
  {
    title: 'Titan Horizon',
    slug: 'titan-horizon',
    brand: 'Titan',
    tags: ['Hot'],
    price: 75000,
    photo: '1515483821233-6c9a6daa5e62',
    collection: 'everyday',
  },
  {
    title: 'Lumina Dive',
    slug: 'lumina-dive',
    brand: 'Lumina',
    tags: ['Exclusive'],
    price: 110000,
    photo: '1556656792-5929a8958582',
    collection: 'classics',
  },
  {
    title: 'Chrono Sport',
    slug: 'chrono-sport',
    brand: 'Chrono',
    tags: ['Classic'],
    price: 140000,
    photo: '1523381210434-271e8be1f52b',
    collection: 'limited',
  },
  {
    title: 'Royal Oak',
    slug: 'royal-oak',
    brand: 'Royal',
    tags: ['Limited'],
    price: 165000,
    photo: '1517841905240-472988babdf9',
    collection: 'limited',
  },
];

const seedCollections = [
  { slug: 'everyday', name: 'Everyday', description: 'Reliable items for daily wear.', sortOrder: 0 },
  { slug: 'classics', name: 'Classics', description: 'Timeless pieces with a story.', sortOrder: 1 },
  { slug: 'limited', name: 'Limited', description: 'Small runs and exclusive editions.', sortOrder: 2 },
];

await db.insert(collectionsTable).values(seedCollections).onConflictDoNothing();
const saved = await db.select().from(collectionsTable);

await db.insert(products).values(
  rows.map((row) => {
    const collection = saved.find((c) => c.slug === row.collection);
    return {
      title: row.title,
      slug: row.slug,
      brand: row.brand,
      description: `Sample ${row.brand} item.`,
      tags: row.tags,
      media: { images: [images(row.photo)], videos: [] },
      priceKobo: row.price * 100,
      stockCount: 10,
      collectionId: collection?.id ?? null,
      isActive: true,
      isFeatured: row.slug === 'apex-automatic',
    };
  }),
).onConflictDoNothing();

const adminPassword = await hashPassword('tolulope');
const adminId = 'admin-00000000-0000-0000-0000-000000000001';
await db.insert(user).values({
  id: adminId,
  name: 'Admin User',
  email: 'henrysmart7878@gmail.com',
  emailVerified: true,
  role: 'admin',
  status: 'active',
}).onConflictDoUpdate({ target: user.email, set: { email: 'henrysmart7878@gmail.com', role: 'admin', status: 'active' } });
await db.insert(account).values({
  id: 'account-admin-0001',
  userId: adminId,
  accountId: 'henrysmart7878@gmail.com',
  providerId: 'credential',
  password: adminPassword,
}).onConflictDoUpdate({ target: account.id, set: { accountId: 'henrysmart7878@gmail.com', password: adminPassword } });

console.log('Seeded admin: henrysmart7878@gmail.com / tolulope');
console.log('Seeded sample collections and products');
await pool.end();
