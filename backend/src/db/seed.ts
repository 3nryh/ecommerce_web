import { hashPassword } from 'better-auth/crypto';
import { db, pool } from './client';
import { collections as collectionsTable, products, user, account } from './schema';

const images = (id: string) => `https://images.unsplash.com/photo-${id}?w=800&auto=format&fit=crop&q=80`;

const rows = [
  {
    title: 'Classic Denim Jacket',
    slug: 'classic-denim-jacket',
    brand: 'UrbanWear',
    tags: ['New'],
    price: 45000,
    photo: '1551028719-00167b16eac5',
    collection: 'wears',
  },
  {
    title: 'Gold Hoop Earrings',
    slug: 'gold-hoop-earrings',
    brand: 'Lumina',
    tags: ['Hot'],
    price: 28000,
    photo: '1535632068939-bbb59428c925',
    collection: 'jewelry',
  },
  {
    title: 'Smart Blender Pro',
    slug: 'smart-blender-pro',
    brand: 'HomeTech',
    tags: ['Exclusive'],
    price: 85000,
    photo: '1570222094114-d054a817f626',
    collection: 'appliances',
  },
  {
    title: 'Leather Sneakers',
    slug: 'leather-sneakers',
    brand: 'Stride',
    tags: ['Classic'],
    price: 62000,
    photo: '1542291026-7eec264c27ff',
    collection: 'footwear',
  },
  {
    title: 'Canvas Tote Bag',
    slug: 'canvas-tote-bag',
    brand: 'CarryAll',
    tags: ['Limited'],
    price: 18000,
    photo: '1553062407-98eeb64c6a62',
    collection: 'bags',
  },
  {
    title: 'Wireless Earbuds',
    slug: 'wireless-earbuds',
    brand: 'SoundWave',
    tags: ['Hot'],
    price: 49000,
    photo: '1505740420928-5e560c06d30e',
    collection: 'electronics',
  },
  {
    title: 'Minimalist Watch',
    slug: 'minimalist-watch',
    brand: 'Timeless',
    tags: ['Classic'],
    price: 120000,
    photo: '1524592094714-0f0654e20314',
    collection: 'accessories',
  },
  {
    title: 'Silk Scarf',
    slug: 'silk-scarf',
    brand: 'Elegance',
    tags: ['Exclusive'],
    price: 22000,
    photo: '1584917865442-de89df76afd3',
    collection: 'accessories',
  },
];

const seedCollections = [
  { slug: 'wears', name: 'Wears', description: 'Clothing and apparel for every occasion.', sortOrder: 0 },
  { slug: 'jewelry', name: 'Jewelry', description: 'Rings, necklaces, bracelets and more.', sortOrder: 1 },
  { slug: 'appliances', name: 'Appliances', description: 'Home and kitchen appliances.', sortOrder: 2 },
  { slug: 'footwear', name: 'Footwear', description: 'Shoes and sandals for every step.', sortOrder: 3 },
  { slug: 'bags', name: 'Bags', description: 'Handbags, backpacks and luggage.', sortOrder: 4 },
  { slug: 'electronics', name: 'Electronics', description: 'Gadgets and tech accessories.', sortOrder: 5 },
  { slug: 'accessories', name: 'Accessories', description: 'Everyday essentials and extras.', sortOrder: 6 },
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
    accountId: adminId,
  providerId: 'credential',
  password: adminPassword,
}).onConflictDoUpdate({ target: account.id, set: { accountId: adminId, password: adminPassword } });

console.log('Seeded admin: henrysmart7878@gmail.com / tolulope');
console.log('Seeded sample collections and products');
await pool.end();
