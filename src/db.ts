import { PrismaClient } from '@prisma/client';
import { config } from './config.js';

export const prisma = new PrismaClient({
  log: config.nodeEnv === 'development' ? ['warn', 'error'] : ['error'],
});

let dbReady = false;

export function isDatabaseReady(): boolean {
  return dbReady;
}

export async function initDatabase(): Promise<boolean> {
  if (!config.databaseUrl) {
    dbReady = false;
    console.log(
      '[DB] DATABASE_URL not set — running with in-memory fallback store. Configure backend/.env for PostgreSQL.'
    );
    return false;
  }

  try {
    const connectPromise = prisma.$connect().then(() => prisma.$queryRaw`SELECT 1`);
    const timeoutPromise = new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error('PostgreSQL connection timeout (10000ms)')), 10_000)
    );
    await Promise.race([connectPromise, timeoutPromise]);
    dbReady = true;
    console.log('[DB] Connected to PostgreSQL via Prisma.');
    return true;
  } catch (err) {
    dbReady = false;
    const msg = err instanceof Error ? err.message : String(err);
    console.warn(
      `[DB] PostgreSQL unavailable (${msg.split('\n')[0]}) — using in-memory fallback store.`
    );
    return false;
  }
}
