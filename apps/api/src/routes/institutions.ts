import { count, eq } from 'drizzle-orm';
import { Router } from 'express';
import { z } from 'zod';
import { db } from '../db/client.js';
import { courses, institutions, users } from '../db/schema.js';
import { authMw, hashPassword, requireRoles } from '../lib/auth.js';
import { DEFAULT_THEME, slugify, THEME_PRESETS } from '../lib/helpers.js';

export const institutionsRouter = Router();
export const publicInstitutionsRouter = Router();

const themeSchema = z
  .object({
    primary: z.string().optional(),
    primaryDark: z.string().optional(),
    secondary: z.string().optional(),
    surfaceLight: z.string().optional(),
    surfaceDark: z.string().optional(),
    ink: z.string().optional(),
    success: z.string().optional(),
  })
  .passthrough();

const createSchema = z.object({
  nameAr: z.string().min(2, 'اسم المؤسسة مطلوب'),
  nameEn: z.string().default(''),
  type: z.enum(['university', 'school', 'training_center', 'academy', 'institute']).default('university'),
  email: z.string().email('بريد المؤسسة غير صالح').optional().or(z.literal('')),
  phone: z.string().default(''),
  address: z.string().default(''),
  description: z.string().default(''),
  plan: z.enum(['free', 'pro', 'enterprise']).default('free'),
  status: z.enum(['trial', 'active', 'suspended']).default('active'),
  themePreset: z.enum(['chi', 'emerald', 'royal', 'slate']).default('chi'),
  admin: z.object({
    fullName: z.string().min(2, 'اسم مدير المؤسسة مطلوب'),
    email: z.string().email('بريد المدير غير صالح'),
    password: z.string().min(6, 'كلمة المرور 6 أحرف على الأقل'),
    phone: z.string().default(''),
  }),
});

async function uniqueSlug(base: string) {
  let slug = slugify(base);
  let i = 2;
  while ((await db.select().from(institutions).where(eq(institutions.slug, slug)).limit(1))[0]) {
    slug = `${slugify(base)}-${i++}`;
  }
  return slug;
}

async function createInstitution(input: z.infer<typeof createSchema>, forceStatus?: string) {
  const slug = await uniqueSlug(input.nameEn || input.nameAr);
  const theme = THEME_PRESETS[input.themePreset] || DEFAULT_THEME;
  return await db.transaction(async (tx) => {
    const inst = (await tx
      .insert(institutions)
      .values({
        slug,
        nameAr: input.nameAr,
        nameEn: input.nameEn,
        type: input.type,
        email: input.email || '',
        phone: input.phone,
        address: input.address,
        description: input.description,
        plan: input.plan,
        status: forceStatus || input.status,
        themeJson: JSON.stringify(theme),
      })
      .returning())[0];

    const admin = (await tx
      .insert(users)
      .values({
        institutionId: inst.id,
        email: input.admin.email.toLowerCase(),
        passwordHash: hashPassword(input.admin.password),
        fullName: input.admin.fullName,
        role: 'INSTITUTION_ADMIN',
        phone: input.admin.phone,
      })
      .returning())[0];

    return { institution: inst, admin };
  });
}

async function withStats(inst: typeof institutions.$inferSelect) {
  const usersCount = (await db.select({ c: count() }).from(users).where(eq(users.institutionId, inst.id)).limit(1))[0]?.c ?? 0;
  const coursesCount = (await db.select({ c: count() }).from(courses).where(eq(courses.institutionId, inst.id)).limit(1))[0]?.c ?? 0;
  const allUsers = await db.select({ role: users.role }).from(users).where(eq(users.institutionId, inst.id));
  return {
    ...inst,
    theme: safeParseTheme(inst.themeJson),
    stats: {
      users: usersCount,
      courses: coursesCount,
      students: allUsers.filter((u) => u.role === 'STUDENT').length,
      teachers: allUsers.filter((u) => u.role === 'TEACHER').length,
    },
  };
}

export function safeParseTheme(json: string | null | undefined) {
  try {
    return { ...DEFAULT_THEME, ...(JSON.parse(json || '{}') as object) };
  } catch {
    return DEFAULT_THEME;
  }
}

/** Public: active institutions for the login picker (no auth). */
publicInstitutionsRouter.get('/public', async (_req, res) => {
  const rows = (await db.select().from(institutions)).filter((i) => i.status !== 'suspended');
  res.json(
    rows.map((i) => ({
      id: i.id,
      slug: i.slug,
      nameAr: i.nameAr,
      nameEn: i.nameEn,
      type: i.type,
      theme: safeParseTheme(i.themeJson),
    })),
  );
});

/** Public self-service registration (SaaS): creates a *trial* institution + its admin. */
publicInstitutionsRouter.post('/register', async (req, res) => {
  const parsed = createSchema.safeParse({ ...req.body, status: 'trial', plan: req.body?.plan || 'free' });
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || 'بيانات غير صحيحة' });
  try {
    const { institution, admin } = await createInstitution(parsed.data, 'trial');
    res.status(201).json({
      message: 'تم إنشاء مؤسستك بنجاح (تجريبي). يمكنك تسجيل الدخول الآن بحساب المدير.',
      institution: { id: institution.id, slug: institution.slug, nameAr: institution.nameAr, status: institution.status },
      adminEmail: admin.email,
    });
  } catch (e) {
    res.status(400).json({ error: 'تعذر إنشاء المؤسسة — قد يكون البريد مستخدماً مسبقاً' });
    void e;
  }
});

// --- Authenticated (Super Admin manages all; institution admin manages own) ---
institutionsRouter.use(authMw);

institutionsRouter.get('/', requireRoles('PLATFORM_SUPER_ADMIN'), async (_req, res) => {
  res.json((await db.select().from(institutions)).map(withStats));
});

institutionsRouter.post('/', requireRoles('PLATFORM_SUPER_ADMIN'), async (req, res) => {
  const parsed = createSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || 'بيانات غير صحيحة' });
  try {
    const { institution, admin } = await createInstitution(parsed.data);
    res.status(201).json({ institution: await withStats(institution), adminEmail: admin.email });
  } catch {
    res.status(400).json({ error: 'تعذر إنشاء المؤسسة — قد يكون البريد مستخدماً مسبقاً' });
  }
});

institutionsRouter.get('/:id', async (req, res) => {
  const id = Number(req.params.id);
  const isSelf = req.user?.role !== 'PLATFORM_SUPER_ADMIN' && req.user?.institutionId === id;
  if (req.user?.role !== 'PLATFORM_SUPER_ADMIN' && !isSelf) {
    return res.status(403).json({ error: 'ليس لديك صلاحية الوصول لهذه المؤسسة' });
  }
  const inst = (await db.select().from(institutions).where(eq(institutions.id, id)).limit(1))[0];
  if (!inst) return res.status(404).json({ error: 'المؤسسة غير موجودة' });
  res.json(await withStats(inst));
});

const patchSchema = z.object({
  nameAr: z.string().min(2).optional(),
  nameEn: z.string().optional(),
  type: z.enum(['university', 'school', 'training_center', 'academy', 'institute']).optional(),
  email: z.string().optional(),
  phone: z.string().optional(),
  address: z.string().optional(),
  description: z.string().optional(),
  status: z.enum(['trial', 'active', 'suspended']).optional(),
  plan: z.enum(['free', 'pro', 'enterprise']).optional(),
  theme: themeSchema.optional(),
});

institutionsRouter.patch('/:id', async (req, res) => {
  const id = Number(req.params.id);
  const isSelfAdmin = req.user?.institutionId === id && req.user?.role === 'INSTITUTION_ADMIN';
  if (req.user?.role !== 'PLATFORM_SUPER_ADMIN' && !isSelfAdmin) {
    return res.status(403).json({ error: 'ليس لديك صلاحية تعديل هذه المؤسسة' });
  }
  const parsed = patchSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || 'بيانات غير صحيحة' });
  const inst = (await db.select().from(institutions).where(eq(institutions.id, id)).limit(1))[0];
  if (!inst) return res.status(404).json({ error: 'المؤسسة غير موجودة' });

  // Institution admins cannot change plan/status/type of their own tenant.
  const { theme, status, plan, type, ...rest } = parsed.data;
  const patch: Partial<typeof institutions.$inferInsert> = { ...rest, updatedAt: Date.now() };
  if (req.user!.role === 'PLATFORM_SUPER_ADMIN') {
    if (status) patch.status = status;
    if (plan) patch.plan = plan;
    if (type) patch.type = type;
  }
  if (theme) patch.themeJson = JSON.stringify({ ...safeParseTheme(inst.themeJson), ...theme });
  const updated = (await db.update(institutions).set(patch).where(eq(institutions.id, id)).returning())[0];
  res.json(await withStats(updated));
});
