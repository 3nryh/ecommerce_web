import { hashPassword } from 'better-auth/crypto';
import { db, pool } from './client';
import { collections as collectionsTable, products, user, account } from './schema';

const images = (id: string) => `https://images.unsplash.com/photo-${id}?w=1200&auto=format&fit=crop&q=85`;

const rows = [
  {
    title: 'Classic Denim Jacket',
    slug: 'classic-denim-jacket',
    brand: 'UrbanWear',
    tags: ['New'],
    price: 45000,
    rating: 4.8,
    compareAt: 55000,
    photo: '1551028719-00167b16eac5',
    collection: 'wears',
  },
  {
    title: 'Smart Blender Pro',
    slug: 'smart-blender-pro',
    brand: 'HomeTech',
    tags: ['Exclusive'],
    price: 85000,
    rating: 4.9,
    compareAt: 110000,
    photo: '1562114809-958a4a76933c',
    collection: 'appliances',
  },
  {
    title: 'Leather Sneakers',
    slug: 'leather-sneakers',
    brand: 'Stride',
    tags: ['Classic'],
    price: 62000,
    rating: 4.7,
    compareAt: 78000,
    photo: '1542291026-7eec264c27ff',
    collection: 'footwear',
  },
  {
    title: 'Canvas Tote Bag',
    slug: 'canvas-tote-bag',
    brand: 'CarryAll',
    tags: ['Limited'],
    price: 18000,
    rating: 4.6,
    compareAt: 25000,
    photo: '1535981444082-2a5dc0548ef3',
    collection: 'bags',
  },
  {
    title: 'Wireless Earbuds',
    slug: 'wireless-earbuds',
    brand: 'SoundWave',
    tags: ['Hot'],
    price: 49000,
    rating: 4.9,
    compareAt: 65000,
    photo: '1755182529034-189a6051faae',
    collection: 'electronics',
  },
  {
    title: 'Minimalist Watch',
    slug: 'minimalist-watch',
    brand: 'Timeless',
    tags: ['Classic'],
    price: 120000,
    rating: 4.8,
    compareAt: 150000,
    photo: '1524592094714-0f0654e20314',
    collection: 'accessories',
  },
  {
    title: 'Silk Scarf',
    slug: 'silk-scarf',
    brand: 'Elegance',
    tags: ['Exclusive'],
    price: 22000,
    rating: 4.5,
    compareAt: 32000,
    photo: '1584917865442-de89df76afd3',
    collection: 'accessories',
  },
  {
    title: 'Gold Hoop Earrings',
    slug: 'gold-hoop-earrings',
    brand: 'Lumina',
    tags: ['Hot'],
    price: 28000,
    rating: 4.9,
    compareAt: 38000,
    photo: '1632525231035-c054cd5019db',
    collection: 'accessories',
  },
  {
    title: 'Vanguard Steel',
    slug: 'vanguard-steel',
    brand: 'Vanguard',
    tags: ['Classic'],
    price: 65000,
    rating: 4.7,
    compareAt: 82000,
    photo: '1522312346375-d1a52e2b99b3',
    collection: 'accessories',
  },
  {
    title: 'Titan Horizon',
    slug: 'titan-horizon',
    brand: 'Titan',
    tags: ['Hot'],
    price: 75000,
    rating: 4.8,
    compareAt: 95000,
    photo: '1612817159949-195b6eb9e31a',
    collection: 'accessories',
  },
  {
    title: 'Nocturne Black',
    slug: 'nocturne-black',
    brand: 'Nocturne',
    tags: ['Exclusive'],
    price: 120000,
    rating: 4.6,
    compareAt: 150000,
    photo: '1619134778706-7015533a6150',
    collection: 'accessories',
  },
  {
    title: 'Lumina Dive',
    slug: 'lumina-dive',
    brand: 'Lumina',
    tags: ['Exclusive'],
    price: 110000,
    rating: 4.9,
    compareAt: 140000,
    photo: '1589391943533-d6856910b7a8',
    collection: 'accessories',
  },
];

const seedCollections = [
  { slug: 'wears', name: 'Wears', description: 'Clothing and apparel for every occasion.', sortOrder: 0 },
  { slug: 'appliances', name: 'Appliances', description: 'Home and kitchen appliances.', sortOrder: 1 },
  { slug: 'footwear', name: 'Footwear', description: 'Shoes and sandals for every step.', sortOrder: 2 },
  { slug: 'bags', name: 'Bags', description: 'Handbags, backpacks and luggage.', sortOrder: 3 },
  { slug: 'electronics', name: 'Electronics', description: 'Gadgets and tech accessories.', sortOrder: 4 },
  { slug: 'accessories', name: 'Accessories', description: 'Everyday essentials and extras.', sortOrder: 5 },
];

await db.insert(collectionsTable).values(seedCollections).onConflictDoNothing();
const saved = await db.select().from(collectionsTable);

const productValues = (row: (typeof rows)[number], collectionId: string | null) => ({
  title: row.title,
  slug: row.slug,
  brand: row.brand,
  description: `Sample ${row.brand} item.`,
  tags: row.tags,
  media: { images: [images(row.photo)], videos: [] },
  priceKobo: row.price * 100,
  ratingAvg: row.rating ?? 0,
  compareAtKobo: row.compareAt ? row.compareAt * 100 : null,
  stockCount: 10,
  collectionId,
  isActive: true,
  isFeatured: row.slug === 'apex-automatic',
});

for (const row of rows) {
  const collection = saved.find((c) => c.slug === row.collection);
  await db.insert(products).values(productValues(row, collection?.id ?? null)).onConflictDoUpdate({
    target: products.slug,
    set: productValues(row, collection?.id ?? null),
  });
}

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
    accountId: adminId,
  providerId: 'credential',
  password: adminPassword,
}).onConflictDoUpdate({ target: account.id, set: { accountId: adminId, password: adminPassword } });

console.log('Seeded admin: henrysmart7878@gmail.com / tolulope');
console.log('Seeded sample collections and products');
await pool.end();
