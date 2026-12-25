import { Pool } from 'pg';
const p = new Pool({ connectionString: process.env.DATABASE_URL! });
const { rows } = await p.query<{ tablename: string }>(
  "SELECT tablename FROM pg_tables WHERE schemaname='public'"
);
for (const { tablename } of rows) {
  await p.query(`DROP TABLE IF EXISTS "public"."${tablename}" CASCADE`);
}
await p.query(`
  CREATE TABLE IF NOT EXISTS _migrations (
    id VARCHAR(255) PRIMARY KEY,
    applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )
`);
console.log('Schema reset');
await p.end();
