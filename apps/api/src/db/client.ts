import { drizzle } from 'drizzle-orm/postgres-js';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import postgres from 'postgres';
import * as schema from './schema.js';

/**
 * PostgreSQL connection (Supabase in production — any DATABASE_URL works:
 * Supabase pooler URI, docker-compose local Postgres, Neon, ...).
 * Migrations from ./drizzle run automatically on boot (tracked in
 * _chilms_migrations), so a fresh deploy works with no manual step.
 */

const url = process.env.DATABASE_URL;
if (!url) {
  throw new Error(
    'DATABASE_URL is not set. Provide a PostgreSQL connection string ' +
      '(Supabase: Project Settings → Database → Connection pooling URI). ' +
      'For local dev: docker compose up -d and use ' +
      'postgresql://chilms:chilms@localhost:5432/chilms. See README → Deployment.',
  );
}

const isLocal = /@(localhost|127\.0\.0\.1)[:/]/.test(url);

export const client = postgres(url, {
  ssl: isLocal ? false : 'require',
  // Transaction-mode poolers (Supabase :6543) cannot keep named prepared
  // statements between transactions; unnamed statements avoid the issue.
  prepare: false,
  max: 10,
});

export const db = drizzle(client, { schema });

const here = path.dirname(fileURLToPath(import.meta.url)); // .../src/db (or dist/db)
const migrationsDir = [
  path.resolve(here, '../../drizzle'), // tsx: apps/api/src/db → apps/api/drizzle
  path.resolve(here, '../drizzle'),
  path.resolve(process.cwd(), 'drizzle'),
  path.resolve(process.cwd(), 'apps/api/drizzle'),
].find((p) => existsSync(p));

/** Apply any pending SQL migrations from ./drizzle, oldest first. */
export async function runMigrations(): Promise<void> {
  if (!migrationsDir) throw new Error('Migrations directory (drizzle/) not found');
  await client`CREATE TABLE IF NOT EXISTS _chilms_migrations (name text PRIMARY KEY, applied_at bigint NOT NULL)`;
  const done = new Set(
    (await client<{ name: string }[]>`SELECT name FROM _chilms_migrations`).map((r) => r.name),
  );
  const files = readdirSync(migrationsDir)
    .filter((f) => f.endsWith('.sql'))
    .sort();
  for (const f of files) {
    if (done.has(f)) continue;
    const sql = readFileSync(path.join(migrationsDir, f), 'utf8');
    await client.begin(async (tx) => {
      await tx.unsafe(sql);
      await tx`INSERT INTO _chilms_migrations (name, applied_at) VALUES (${f}, ${Date.now()})`;
    });
    console.log(`[migrations] applied ${f}`);
  }
}
