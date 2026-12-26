import { and, desc, eq } from 'drizzle-orm';
import { Router } from 'express';
import { db } from '../db/client.js';
import { notifications } from '../db/schema.js';
import { authMw } from '../lib/auth.js';

export const notificationsRouter = Router();
notificationsRouter.use(authMw);

notificationsRouter.get('/', (req, res) => {
  const rows = db
    .select()
    .from(notifications)
    .where(eq(notifications.userId, req.user!.id))
    .orderBy(desc(notifications.createdAt))
    .limit(100)
    .all();
  res.json({
    items: rows,
    unreadCount: rows.filter((r) => !r.isRead).length,
  });
});

notificationsRouter.patch('/:id/read', (req, res) => {
  db.update(notifications)
    .set({ isRead: 1 })
    .where(and(eq(notifications.id, Number(req.params.id)), eq(notifications.userId, req.user!.id)))
    .run();
  res.json({ ok: true });
});

notificationsRouter.post('/read-all', (req, res) => {
  db.update(notifications)
    .set({ isRead: 1 })
    .where(and(eq(notifications.userId, req.user!.id), eq(notifications.isRead, 0)))
    .run();
  res.json({ ok: true });
});
