import { and, asc, eq } from 'drizzle-orm';
import { Router } from 'express';
import { z } from 'zod';
import { db } from '../db/client.js';
import { academicUnits, courses } from '../db/schema.js';
import { authMw, requireRoles, requireTenant } from '../lib/auth.js';

export const unitsRouter = Router();
unitsRouter.use(authMw);

const KINDS = [
  'faculty', 'department', 'program', 'semester',
  'stage', 'grade', 'class', 'batch', 'group', 'track', 'cohort',
] as const;

const unitSchema = z.object({
  parentId: z.number().nullable().optional(),
  kind: z.enum(KINDS),
  nameAr: z.string().min(1, 'الاسم مطلوب'),
  nameEn: z.string().default(''),
  code: z.string().default(''),
  accentColor: z.string().default(''),
  sortOrder: z.number().int().default(0),
});

unitsRouter.get('/', async (req, res) => {
  const tid = requireTenant(req, res);
  if (!tid) return;
  const rows = await db
    .select()
    .from(academicUnits)
    .where(eq(academicUnits.institutionId, tid))
    .orderBy(asc(academicUnits.sortOrder), asc(academicUnits.id));
  const courseRows = await db.select({ unitId: courses.unitId }).from(courses).where(eq(courses.institutionId, tid));
  const counts = new Map<number, number>();
  for (const c of courseRows) if (c.unitId) counts.set(c.unitId, (counts.get(c.unitId) || 0) + 1);
  res.json(rows.map((r) => ({ ...r, coursesCount: counts.get(r.id) || 0 })));
});

unitsRouter.post('/', requireRoles('PLATFORM_SUPER_ADMIN', 'INSTITUTION_ADMIN', 'ACADEMIC_MANAGER'), async (req, res) => {
  const tid = requireTenant(req, res);
  if (!tid) return;
  const parsed = unitSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || 'بيانات غير صحيحة' });
  if (parsed.data.parentId) {
    const parent = (await db
      .select()
      .from(academicUnits)
      .where(and(eq(academicUnits.id, parsed.data.parentId), eq(academicUnits.institutionId, tid))).limit(1))[0];
    if (!parent) return res.status(400).json({ error: 'العنصر الأب غير موجود في هذه المؤسسة' });
  }
  const row = (await db
    .insert(academicUnits)
    .values({ ...parsed.data, parentId: parsed.data.parentId ?? null, institutionId: tid })
    .returning())[0];
  res.status(201).json({ ...row, coursesCount: 0 });
});

unitsRouter.patch('/:id', requireRoles('PLATFORM_SUPER_ADMIN', 'INSTITUTION_ADMIN', 'ACADEMIC_MANAGER'), async (req, res) => {
  const tid = requireTenant(req, res);
  if (!tid) return;
  const id = Number(req.params.id);
  const parsed = unitSchema.partial().safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || 'بيانات غير صحيحة' });
  const existing = (await db
    .select()
    .from(academicUnits)
    .where(and(eq(academicUnits.id, id), eq(academicUnits.institutionId, tid))).limit(1))[0];
  if (!existing) return res.status(404).json({ error: 'غير موجود' });
  if (parsed.data.parentId === id) return res.status(400).json({ error: 'لا يمكن أن يكون العنصر أباً لنفسه' });
  const updated = (await db
    .update(academicUnits)
    .set({ ...parsed.data, updatedAt: Date.now() })
    .where(eq(academicUnits.id, id))
    .returning())[0];
  res.json(updated);
});

unitsRouter.delete('/:id', requireRoles('PLATFORM_SUPER_ADMIN', 'INSTITUTION_ADMIN', 'ACADEMIC_MANAGER'), async (req, res) => {
  const tid = requireTenant(req, res);
  if (!tid) return;
  const id = Number(req.params.id);
  const children = await db
    .select()
    .from(academicUnits)
    .where(and(eq(academicUnits.parentId, id), eq(academicUnits.institutionId, tid)));
  if (children.length) return res.status(400).json({ error: 'لا يمكن حذف عنصر له عناصر فرعية — احذف الفروع أولاً' });
  await db.delete(academicUnits).where(and(eq(academicUnits.id, id), eq(academicUnits.institutionId, tid)));
  res.json({ ok: true });
});
