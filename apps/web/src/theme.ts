/**
 * CHILMS theming.
 *
 * Default theme = CHI Institute (official):
 *  primary #7a1b3d · primaryDark #4e0f27 · secondary #f48e06 ·
 *  surfaceLight #faf6f2 · surfaceDark #141012 · ink #1f1a1c · emerald #059669
 *
 * Each institution stores its own tokens; `applyTheme` writes them as CSS
 * variables so the whole UI re-brands live.
 */

export interface InstitutionTheme {
  primary: string;
  primaryDark: string;
  secondary: string;
  surfaceLight: string;
  surfaceDark: string;
  ink: string;
  success: string;
}

export const CHI_THEME: InstitutionTheme = {
  primary: '#7a1b3d',
  primaryDark: '#4e0f27',
  secondary: '#f48e06',
  surfaceLight: '#faf6f2',
  surfaceDark: '#141012',
  ink: '#1f1a1c',
  success: '#059669',
};

export const THEME_PRESETS: Array<{ id: string; labelAr: string; hint: string; theme: InstitutionTheme }> = [
  {
    id: 'chi',
    labelAr: 'ثيم معهد CHI',
    hint: 'الافتراضي — عنابي وأمبري',
    theme: CHI_THEME,
  },
  {
    id: 'emerald',
    labelAr: 'أكاديمي زمردي',
    hint: 'أخضر جامعي هادئ',
    theme: {
      primary: '#065f46', primaryDark: '#022c22', secondary: '#d97706',
      surfaceLight: '#f4f8f5', surfaceDark: '#0c1210', ink: '#17201b', success: '#059669',
    },
  },
  {
    id: 'royal',
    labelAr: 'أزرق ملكي',
    hint: 'ثقة كلاسيكية',
    theme: {
      primary: '#1e40af', primaryDark: '#172554', secondary: '#f59e0b',
      surfaceLight: '#f5f7fc', surfaceDark: '#0d1017', ink: '#161a24', success: '#059669',
    },
  },
  {
    id: 'slate',
    labelAr: 'رمادي عصري',
    hint: 'محايد واحترافي',
    theme: {
      primary: '#334155', primaryDark: '#0f172a', secondary: '#f48e06',
      surfaceLight: '#f8fafc', surfaceDark: '#111111', ink: '#1e293b', success: '#10b981',
    },
  },
];

/** Official CHI department accent colors. */
export const DEPARTMENT_ACCENTS = [
  { labelAr: 'الهندسة', color: '#eab830' },
  { labelAr: 'علوم الحاسب', color: '#00c451' },
  { labelAr: 'إدارة الأعمال ونظم المعلومات', color: '#d80089' },
];

export const ACCENT_PALETTE = [
  '#7a1b3d', '#eab830', '#00c451', '#d80089', '#f48e06',
  '#1e40af', '#059669', '#7c3aed', '#dc2626', '#0891b2',
];

/** Interactive reader modes (official colors). */
export type ReaderMode = 'light' | 'sepia' | 'dark';

export const READER_MODES: Record<ReaderMode, { labelAr: string; paper: string; backdrop: string; ink: string }> = {
  light: { labelAr: 'نهاري', paper: '#ffffff', backdrop: '#ffffff', ink: '#1f1a1c' },
  sepia: { labelAr: 'دافئ', paper: '#fbf6ec', backdrop: '#efe7d8', ink: '#2b2118' },
  dark: { labelAr: 'ليلي', paper: '#1c1619', backdrop: '#120e10', ink: '#ece4e6' },
};

/** Reader highlight colors (official). */
export const HIGHLIGHT_COLORS = ['#fde047', '#86efac', '#f9a8d4', '#93c5fd'];

const VAR_MAP: Record<keyof InstitutionTheme, string> = {
  primary: '--color-primary',
  primaryDark: '--color-primary-dark',
  secondary: '--color-accent',
  surfaceLight: '--color-surface',
  surfaceDark: '--color-surface-dark',
  ink: '--color-ink',
  success: '--color-success',
};

export function applyTheme(theme: Partial<InstitutionTheme> | null | undefined) {
  if (!theme || typeof document === 'undefined') return;
  const merged = { ...CHI_THEME, ...theme };
  const root = document.documentElement;
  for (const [key, cssVar] of Object.entries(VAR_MAP) as Array<[keyof InstitutionTheme, string]>) {
    root.style.setProperty(cssVar, merged[key]);
  }
  document.body.style.backgroundColor = merged.surfaceLight;
}
