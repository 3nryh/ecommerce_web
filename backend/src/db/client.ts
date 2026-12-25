import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { neonConfig, Pool as NeonPool } from '@neondatabase/serverless';
import { drizzle as neonDrizzle } from 'drizzle-orm/neon-serverless';
import { Pool as PgPool } from 'pg';
import { drizzle as pgDrizzle } from 'drizzle-orm/node-postgres';
import { env } from '../env';
import * as schema from './schema';

neonConfig.poolQueryViaFetch = true;

const usePg = process.env.USE_PG === 'true' || env.NODE_ENV === 'test';

export const pool: PgPool | NeonPool = usePg
  ? new PgPool({ connectionString: env.DATABASE_URL })
  : new NeonPool({ connectionString: env.DATABASE_URL });

export const db: NodePgDatabase<typeof schema> = (usePg
  ? pgDrizzle(pool as PgPool, { schema })
  : neonDrizzle(pool as NeonPool, { schema })) as NodePgDatabase<typeof schema>;