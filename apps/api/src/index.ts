import cors from 'cors';
import express, { type NextFunction, type Request, type Response } from 'express';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { db, runMigrations } from './db/client.js';
import { institutions } from './db/schema.js';
import { authRouter } from './routes/auth.js';
import { assignmentsRouter } from './routes/assignments.js';
import { coursesRouter } from './routes/courses.js';
import { dashboardRouter } from './routes/dashboard.js';
import { institutionsRouter, publicInstitutionsRouter } from './routes/institutions.js';
import { libraryRouter } from './routes/library.js';
import { notificationsRouter } from './routes/notifications.js';
import { unitsRouter } from './routes/units.js';
import { usersRouter } from './routes/users.js';

const app = express();
const here = path.dirname(fileURLToPath(import.meta.url)); // .../apps/api/src (or dist)

app.use(cors({ origin: true }));
app.use(express.json({ limit: '2mb' }));

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'chilms-api', ts: Date.now() });
});

// Public routes (login picker + SaaS self-service registration)
app.use('/api/institutions', publicInstitutionsRouter);

// Authenticated API
app.use('/api/auth', authRouter);
app.use('/api/institutions', institutionsRouter);
app.use('/api/units', unitsRouter);
app.use('/api/users', usersRouter);
app.use('/api/courses', coursesRouter);
app.use('/api/assignments', assignmentsRouter);
app.use('/api', libraryRouter); // /api/books, /api/highlights
app.use('/api/notifications', notificationsRouter);
app.use('/api/dashboard', dashboardRouter);

// Serve the built SPA (apps/web/dist) in production / preview mode.
const webDistCandidates = [
  path.resolve(here, '../../web/dist'), // tsx: apps/api/src -> apps/web/dist
  path.resolve(here, '../web/dist'),
  path.resolve(process.cwd(), 'apps/web/dist'),
  path.resolve(process.cwd(), '../web/dist'),
];
const webDist = webDistCandidates.find((p) => existsSync(path.join(p, 'index.html')));

if (webDist) {
  app.use(express.static(webDist));
  // SPA fallback — Express 5 dropped the '*' wildcard route syntax.
  app.use((req, res, next) => {
    if (req.method !== 'GET' || req.path.startsWith('/api')) return next();
    res.sendFile(path.join(webDist, 'index.html'));
  });
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error(err);
  res.status(500).json({ error: 'حدث خطأ في الخادم' });
});

const PORT = Number(process.env.PORT || 4000);

await runMigrations();

// First boot on a fresh host: seed the demo data once so the app works
// out of the box (login accounts etc.). No-op when data already exists.
try {
  const first = (await db.select({ id: institutions.id }).from(institutions).limit(1))[0];
  if (!first) {
    console.log('Empty database — seeding demo data…');
    await import('./db/seed.js');
  }
} catch (err) {
  console.error('Auto-seed skipped:', err);
}

app.listen(PORT, '0.0.0.0', () => {
  console.log(`CHILMS API listening on http://0.0.0.0:${PORT}${webDist ? ' (+ SPA)' : ' (API only — build web first)'}`);
});
