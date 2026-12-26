import { db } from '../db/client.js';
import { notifications, users } from '../db/schema.js';

/** CHI default theme — also the platform default for new institutions. */
export const DEFAULT_THEME = {
  primary: '#7a1b3d',
  primaryDark: '#4e0f27',
  secondary: '#f48e06',
  surfaceLight: '#faf6f2',
  surfaceDark: '#141012',
  ink: '#1f1a1c',
  success: '#059669',
};

export const THEME_PRESETS: Record<string, typeof DEFAULT_THEME> = {
  chi: DEFAULT_THEME,
  emerald: {
    primary: '#065f46', primaryDark: '#022c22', secondary: '#d97706',
    surfaceLight: '#f4f8f5', surfaceDark: '#0c1210', ink: '#17201b', success: '#059669',
  },
  royal: {
    primary: '#1e40af', primaryDark: '#172554', secondary: '#f59e0b',
    surfaceLight: '#f5f7fc', surfaceDark: '#0d1017', ink: '#161a24', success: '#059669',
  },
  slate: {
    primary: '#334155', primaryDark: '#0f172a', secondary: '#f48e06',
    surfaceLight: '#f8fafc', surfaceDark: '#111111', ink: '#1e293b', success: '#10b981',
  },
};

export function slugify(input: string): string {
  const base = input
    .normalize('NFKD')
    .replace(/[^\w\s-]/g, ' ')
    .trim()
    .toLowerCase()
    .replace(/[\s_]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  return base || `inst-${Math.random().toString(36).slice(2, 8)}`;
}

export async function notify(
  institutionId: number | null,
  userId: number,
  titleAr: string,
  bodyAr = '',
  type = 'info',
  link = '',
) {
  await db.insert(notifications)
    .values({ institutionId, userId, titleAr, bodyAr, type, link });
}

export async function notifyMany(
  institutionId: number | null,
  userIds: number[],
  titleAr: string,
  bodyAr = '',
  type = 'info',
  link = '',
) {
  const unique = [...new Set(userIds.filter(Boolean))];
  for (const uid of unique) await notify(institutionId, uid, titleAr, bodyAr, type, link);
}

/** Strip secrets before sending a user row to the client. */
export function publicUser(u: typeof users.$inferSelect | Record<string, unknown>) {
  const { passwordHash: _drop, ...rest } = u as typeof users.$inferSelect;
  return rest;
}

/** Deterministic avatar color from a name (stable across renders). */
export const AVATAR_COLORS = ['#7a1b3d', '#b45309', '#065f46', '#1e40af', '#7c2d12', '#581c87', '#0f766e', '#9d174d'];
export function avatarColor(seed: string): string {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  return AVATAR_COLORS[h % AVATAR_COLORS.length];
}

export const num = (v: unknown) => {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : 0;
};
