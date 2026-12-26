import { db } from '../db/client.js';
import { institute, notifications, users } from '../db/schema.js';

/** CHI brand theme (institute singleton overrides via settings). */
export const DEFAULT_THEME = {
  primary: '#7a1b3d',
  primaryDark: '#4e0f27',
  secondary: '#f48e06',
  surfaceLight: '#faf6f2',
  surfaceDark: '#141012',
  ink: '#1f1a1c',
  success: '#059669',
};

/** The single institute row (CHI). */
export async function getInstitute() {
  return (await db.select().from(institute).limit(1))[0] || null;
}

/** Shape sent to the client: parsed theme object, no themeJson string. */
export function serializeInstitute(row: typeof institute.$inferSelect | null) {
  if (!row) return null;
  let theme = DEFAULT_THEME;
  try {
    theme = { ...DEFAULT_THEME, ...JSON.parse(row.themeJson || '{}') };
  } catch {
    /* keep default */
  }
  const { themeJson: _drop, ...rest } = row;
  return { ...rest, theme };
}

export async function notify(
  userId: number,
  titleAr: string,
  bodyAr = '',
  type = 'info',
  link = '',
) {
  await db.insert(notifications).values({ userId, titleAr, bodyAr, type, link });
}

export async function notifyMany(
  userIds: number[],
  titleAr: string,
  bodyAr = '',
  type = 'info',
  link = '',
) {
  const unique = [...new Set(userIds.filter(Boolean))];
  for (const uid of unique) await notify(uid, titleAr, bodyAr, type, link);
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
