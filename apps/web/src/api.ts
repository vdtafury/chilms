const TOKEN_KEY = 'chilms_token';
const TENANT_KEY = 'chilms_tenant_id';

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}
export function setToken(token: string | null) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

export function getTenantId(): number | null {
  const v = localStorage.getItem(TENANT_KEY);
  const n = v ? Number(v) : NaN;
  return Number.isFinite(n) && n > 0 ? n : null;
}
export function setTenantId(id: number | null) {
  if (id) localStorage.setItem(TENANT_KEY, String(id));
  else localStorage.removeItem(TENANT_KEY);
}

/**
 * Base URL for API calls. Empty = same origin (default: API serves the SPA).
 * Set VITE_API_BASE_URL when the frontend is hosted separately (e.g. Vercel)
 * and the API lives on another origin (e.g. Render).
 */
const API_BASE = ((import.meta.env.VITE_API_BASE_URL as string | undefined) || '').replace(/\/$/, '');

interface ApiOptions extends Omit<RequestInit, 'body'> {
  body?: unknown;
  skipTenant?: boolean;
}

export async function api<T = unknown>(path: string, opts: ApiOptions = {}): Promise<T> {
  const { body, skipTenant, ...init } = opts;
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(init.headers as Record<string, string> | undefined),
  };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  if (!skipTenant) {
    const tenant = getTenantId();
    if (tenant) headers['x-institution-id'] = String(tenant);
  }
  const res = await fetch(path.startsWith('/api') ? `${API_BASE}${path}` : `${API_BASE}/api${path}`, {
    ...init,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data as { error?: string }).error || `خطأ ${res.status}`);
  }
  return data as T;
}

export const fmtDate = (ts?: number | null) =>
  ts
    ? new Intl.DateTimeFormat('ar-EG-u-nu-latn', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(ts))
    : '—';

export const fmtDateTime = (ts?: number | null) =>
  ts
    ? new Intl.DateTimeFormat('ar-EG-u-nu-latn', {
        day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit',
      }).format(new Date(ts))
    : '—';

export function dueLabel(dueAt: number) {
  const diff = dueAt - Date.now();
  const abs = Math.abs(diff);
  const days = Math.floor(abs / 86400000);
  const hours = Math.floor((abs % 86400000) / 3600000);
  const prefix = diff >= 0 ? 'متبقي' : 'متأخر';
  if (days >= 1) return `${prefix} ${days} ${days === 1 ? 'يوم' : 'يوم'}`;
  if (hours >= 1) return `${prefix} ${hours} ساعة`;
  return diff >= 0 ? 'بيستلم خلال ساعة' : 'الموعد فات للتو';
}

export const num = (n: number) => new Intl.NumberFormat('en-US').format(n);
