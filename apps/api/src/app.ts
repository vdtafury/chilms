import cors from 'cors';
import express, { type NextFunction, type Request, type Response } from 'express';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { authRouter } from './routes/auth.js';
import { assignmentsRouter } from './routes/assignments.js';
import { coursesRouter } from './routes/courses.js';
import { dashboardRouter } from './routes/dashboard.js';
import { instituteRouter } from './routes/institute.js';
import { libraryRouter } from './routes/library.js';
import { notificationsRouter } from './routes/notifications.js';
import { unitsRouter } from './routes/units.js';
import { usersRouter } from './routes/users.js';

export const app = express();
const here = path.dirname(fileURLToPath(import.meta.url)); // .../apps/api/src (or dist)

app.disable('x-powered-by');

// Security headers for API responses
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// Restricted CORS allowlist (never blindly allow arbitrary origins in production)
const configuredOrigins = (process.env.ALLOWED_ORIGINS || '')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

const defaultProdOrigins = [
  'https://chilms.vercel.app',
  'https://chilms-vdtafurys-projects.vercel.app',
  'https://chilms-git-main-vdtafurys-projects.vercel.app',
];

const isAllowedOrigin = (origin?: string): boolean => {
  if (!origin) return true; // Same-origin or server-to-server requests
  if (configuredOrigins.includes(origin) || defaultProdOrigins.includes(origin)) return true;
  if (/^https:\/\/chilms-[a-z0-9-]+-vdtafurys-projects\.vercel\.app$/.test(origin)) return true;
  if (process.env.NODE_ENV !== 'production' && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) {
    return true;
  }
  // Live-preview proxy hosts (Arena sandbox) — development only, never in production.
  if (
    process.env.NODE_ENV !== 'production' &&
    !process.env.VERCEL &&
    /^https:\/\/\d+-[a-z0-9]+\.e2b\.app$/.test(origin)
  ) {
    return true;
  }
  return false;
};

app.use(
  cors({
    origin(origin, callback) {
      if (isAllowedOrigin(origin)) return callback(null, true);
      return callback(new Error('Origin not allowed by CORS'));
    },
    credentials: true,
  }),
);

app.use(express.json({ limit: '2mb' }));

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'chilms-api', db: 'supabase-postgres', ts: Date.now() });
});

// Public institute profile (PATCH inside the router is admin-guarded)
app.use('/api/institute', instituteRouter);

// Authenticated API
app.use('/api/auth', authRouter);
app.use('/api/units', unitsRouter);
app.use('/api/users', usersRouter);
app.use('/api/courses', coursesRouter);
app.use('/api/assignments', assignmentsRouter);
app.use('/api', libraryRouter); // /api/books, /api/highlights
app.use('/api/notifications', notificationsRouter);
app.use('/api/dashboard', dashboardRouter);

// Serve the built SPA locally / on Render (on Vercel, CDN serves apps/web/dist directly)
if (!process.env.VERCEL) {
  const webDistCandidates = [
    path.resolve(here, '../../web/dist'),
    path.resolve(here, '../web/dist'),
    path.resolve(process.cwd(), 'apps/web/dist'),
    path.resolve(process.cwd(), '../web/dist'),
  ];
  const webDist = webDistCandidates.find((p) => existsSync(path.join(p, 'index.html')));

  if (webDist) {
    app.use(express.static(webDist));
    app.use((req, res, next) => {
      if (req.method !== 'GET' || req.path.startsWith('/api')) return next();
      res.sendFile(path.join(webDist, 'index.html'));
    });
  }
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error(err);
  res.status(500).json({ error: 'حدث خطأ في الخادم' });
});

export default app;
