/**
 * Persistent local Postgres for development — no Docker needed.
 *
 * Serves an embedded PGlite database over the Postgres wire protocol.
 * Data persists in apps/api/data/pglite (gitignored).
 *
 * Usage:
 *   npm run db:local                      (this server, port 54329)
 *   DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:54329/postgres npm run dev:api
 */
import { PGlite } from '@electric-sql/pglite';
import { PGLiteSocketServer } from '@electric-sql/pglite-socket';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import fs from 'node:fs';

const port = Number(process.env.PGLITE_PORT || 54329);
const dataDir =
  process.env.PGLITE_DATA_DIR ||
  path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'data', 'pglite');
fs.mkdirSync(path.dirname(dataDir), { recursive: true });

const db = new PGlite(dataDir);
const server = new PGLiteSocketServer({ db, port, host: '127.0.0.1' });
await server.start();
console.log(
  `[pg] persistent local Postgres on :${port}\n[pg] DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:${port}/postgres`,
);
