import { Pool } from 'pg';

const pool = new Pool({ connectionString: process.env.DATABASE_URL! });
const client = await pool.connect();
const images = (id: string) => `https://images.unsplash.com/photo-${id}?w=800&auto=format&fit=crop&q=80`;
const rows = [
  { title: 'Titan Chronograph', slug: 'titan-chronograph', brand: 'Titan', price: 150000, photo: '1524592094714-0f0654e20314', tags: ['Hot'], collection: 'everyday' },
  { title: 'Urban Runner', slug: 'urban-runner', brand: 'Urban', price: 75000, photo: '1542291026-7eec264c27ff', tags: ['New'], collection: 'classics' },
  { title: 'Luxe Tote', slug: 'luxe-tote', brand: 'Luxe', price: 110000, photo: '1548036328-c9fa89d128fa', tags: ['Exclusive'], collection: 'limited' },
];
try {
  await client.query('BEGIN');
  for (const r of rows) {
    const { rows: cols } = await client.query('SELECT id FROM collections WHERE slug = $1', [r.collection]);
    await client.query(
      `INSERT INTO products (title, slug, brand, description, tags, media, price_kobo, stock_count, collection_id, is_active, is_featured, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, 10, $8, true, false, now(), now())
       ON CONFLICT (slug) DO NOTHING`,
      [r.title, r.slug, r.brand, `Sample ${r.brand} item.`, JSON.stringify(r.tags), JSON.stringify({ images: [images(r.photo)], videos: [] }), r.price * 100, cols[0]?.id ?? null],
    );
  }
  await client.query('COMMIT');
  console.log('Seeded 3 trending products');
} catch (e) {
  await client.query('ROLLBACK');
  console.error(e);
} finally {
  client.release();
  await pool.end();
}
