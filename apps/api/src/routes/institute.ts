import { eq } from 'drizzle-orm';
import { Router } from 'express';
import { z } from 'zod';
import { db } from '../db/client.js';
import { institute } from '../db/schema.js';
import { authMw, requireRoles } from '../lib/auth.js';
import { DEFAULT_THEME, getInstitute, serializeInstitute } from '../lib/helpers.js';

export const instituteRouter = Router();

const patchSchema = z.object({
  nameAr: z.string().min(1).optional(),
  nameEn: z.string().optional(),
  type: z.string().optional(),
  email: z.string().email().or(z.literal('')).optional(),
  phone: z.string().optional(),
  address: z.string().optional(),
  description: z.string().optional(),
  theme: z
    .object({
      primary: z.string().optional(),
      primaryDark: z.string().optional(),
      secondary: z.string().optional(),
      surfaceLight: z.string().optional(),
      surfaceDark: z.string().optional(),
      ink: z.string().optional(),
      success: z.string().optional(),
    })
    .optional(),
});

/** Public institute profile (login branding, footer, settings form load). */
instituteRouter.get('/', async (_req, res) => {
  res.setHeader('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=300');
  res.json(serializeInstitute(await getInstitute()));
});

/** Update institute profile + theme (admin / academic manager). */
instituteRouter.patch(
  '/',
  authMw,
  requireRoles('INSTITUTION_ADMIN', 'ACADEMIC_MANAGER'),
  async (req, res) => {
    const parsed = patchSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || 'بيانات غير صحيحة' });
    const current = await getInstitute();
    if (!current) return res.status(404).json({ error: 'بيانات المعهد غير مهيأة بعد' });

    const { theme, ...fields } = parsed.data;
    const patch: Partial<typeof institute.$inferInsert> = { ...fields, updatedAt: Date.now() };
    if (theme) {
      let merged = DEFAULT_THEME;
      try {
        merged = { ...DEFAULT_THEME, ...JSON.parse(current.themeJson || '{}') };
      } catch {
        /* keep default */
      }
      patch.themeJson = JSON.stringify({ ...merged, ...theme });
    }
    const updated = (
      await db.update(institute).set(patch).where(eq(institute.id, current.id)).returning()
    )[0];
    return res.json(serializeInstitute(updated));
  },
);
