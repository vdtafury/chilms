/**
 * Database client.
 *
 * Uses Node 22's built-in `node:sqlite` (zero native dependencies — no
 * better-sqlite3 build step), driven through Drizzle ORM's synchronous
 * SQLite session so all route code stays synchronous.
 *
 * Production path: swap this file for `drizzle-orm/pg` + PostgreSQL
 * (see docker-compose.yml); the schema and tenant-scoping stay the same.
 */
import { SQLiteBunSession } from 'drizzle-orm/bun-sqlite/session';
import { createTableRelationsHelpers, extractTablesRelationalConfig } from 'drizzle-orm/relations';
import { BaseSQLiteDatabase } from 'drizzle-orm/sqlite-core/db';
import { SQLiteSyncDialect } from 'drizzle-orm/sqlite-core/dialect';
import * as schema from './schema.js';
import { existsSync, mkdirSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { DatabaseSync, type StatementSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url)); // .../apps/api/src/db (or dist/db)

export const dbPath = process.env.DB_PATH
  ? path.resolve(process.env.DB_PATH)
  : path.resolve(here, '../../data/chilms.db');

mkdirSync(path.dirname(dbPath), { recursive: true });

export const sqlite = new DatabaseSync(dbPath);
sqlite.exec('PRAGMA journal_mode = WAL');
sqlite.exec('PRAGMA foreign_keys = ON');

/* --- Adapt node:sqlite to the small client surface Drizzle's sync session needs --- */

type SqlValue = string | number | bigint | Uint8Array | null;

class NodeStatement {
  private readonly stmt: StatementSync;
  private readonly stmtArrays: StatementSync;

  constructor(db: DatabaseSync, sql: string) {
    this.stmt = db.prepare(sql);
    this.stmtArrays = db.prepare(sql);
    this.stmtArrays.setReturnArrays(true);
  }

  run(...params: unknown[]) {
    const r = this.stmt.run(...(params as SqlValue[]));
    return { changes: Number(r.changes), lastInsertRowid: Number(r.lastInsertRowid) };
  }

  all(...params: unknown[]) {
    return this.stmt.all(...(params as SqlValue[]));
  }

  get(...params: unknown[]) {
    return this.stmt.get(...(params as SqlValue[]));
  }

  /** Drizzle's sync session indexes into values(): must return a real array of row-arrays. */
  values(...params: unknown[]) {
    return this.stmtArrays.all(...(params as SqlValue[]));
  }
}

const client = {
  exec(sql: string) {
    sqlite.exec(sql);
  },
  prepare(sql: string) {
    return new NodeStatement(sqlite, sql);
  },
  transaction(fn: (...args: never[]) => unknown) {
    const runner = () => {
      sqlite.exec('BEGIN');
      try {
        const result = fn();
        sqlite.exec('COMMIT');
        return result;
      } catch (err) {
        try {
          sqlite.exec('ROLLBACK');
        } catch {
          /* ignore */
        }
        throw err;
      }
    };
    return Object.assign(runner, { deferred: runner, immediate: runner, exclusive: runner });
  },
};

const dialect = new SQLiteSyncDialect();
const tablesConfig = extractTablesRelationalConfig(schema, createTableRelationsHelpers);
const relSchema = {
  fullSchema: schema,
  schema: tablesConfig.tables,
  tableNamesMap: tablesConfig.tableNamesMap,
};
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const session = new SQLiteBunSession(client as any, dialect, relSchema as never, {});

export const db = new BaseSQLiteDatabase('sync', dialect, session, relSchema);
(db as unknown as { $client: unknown }).$client = client;

/**
 * Apply generated SQL migrations (drizzle/*.sql) exactly once, tracked in
 * `_chilms_migrations`. Runs automatically on boot and before seeding.
 */
export function runMigrations() {
  const dir = path.resolve(here, '../../drizzle');
  if (!existsSync(dir)) return; // run `npm run db:generate` first
  sqlite.exec(
    `CREATE TABLE IF NOT EXISTS "_chilms_migrations" ("name" TEXT PRIMARY KEY NOT NULL, "applied_at" INTEGER NOT NULL)`,
  );
  const applied = new Set(
    (sqlite.prepare(`SELECT "name" FROM "_chilms_migrations"`).all() as Array<{ name: string }>).map(
      (r) => r.name,
    ),
  );
  const files = readdirSync(dir)
    .filter((f) => f.endsWith('.sql'))
    .sort();
  for (const file of files) {
    if (applied.has(file)) continue;
    const sqlText = readFileSync(path.join(dir, file), 'utf8');
    sqlite.exec(sqlText);
    sqlite.prepare(`INSERT INTO "_chilms_migrations" ("name", "applied_at") VALUES (?, ?)`).run(file, Date.now());
  }
}
