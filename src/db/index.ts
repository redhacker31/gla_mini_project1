import { drizzle } from 'drizzle-orm/node-postgres';
import pg from 'pg';
import * as schema from './schema.ts';

const { Pool } = pg;

declare global {
  // eslint-disable-next-line no-var
  var _postgresPool: pg.Pool | undefined;
}

function getPool(): pg.Pool {
  if (!globalThis._postgresPool) {
    const pool = new Pool({
      host: process.env.SQL_HOST || '127.0.0.1',
      port: Number(process.env.SQL_PORT || 5432),
      user: process.env.SQL_USER,
      password: process.env.SQL_PASSWORD,
      database: process.env.SQL_DB_NAME,
      max: 10,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 5000,
    });

    pool.on('error', (err) => {
      console.error('Unexpected idle PostgreSQL client error:', err.message);
    });

    globalThis._postgresPool = pool;
  }
  return globalThis._postgresPool;
}

export const pool = getPool();
export const db = drizzle(pool, { schema });
export * from './schema.ts';
