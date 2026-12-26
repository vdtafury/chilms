const TOKEN_KEY = 'chilms_token';

// Lightweight in-memory GET cache (20s TTL) so tab switches render instantly.
// Automatically cleared on any mutation (POST/PATCH/PUT/DELETE) or auth change.
const GET_CACHE_TTL_MS = 20_000;
const getCache = new Map<string, { ts: number; data: unknown }>();
const inflightGet = new Map<string, Promise<unknown>>();

export function clearApiCache() {
  getCache.clear();
  inflightGet.clear();
}

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}
export function setToken(token: string | null) {
  clearApiCache();
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

const API_BASE = ((import.meta.env.VITE_API_BASE_URL as string | undefined) || '').replace(/\/$/, '');

interface ApiOptions extends Omit<RequestInit, 'body'> {
  body?: unknown;
  noCache?: boolean;
}

export async function api<T = unknown>(path: string, opts: ApiOptions = {}): Promise<T> {
  const { body, noCache, ...init } = opts;
  const method = (init.method || 'GET').toUpperCase();
  const url = path.startsWith('/api') ? `${API_BASE}${path}` : `${API_BASE}/api${path}`;
  const token = getToken();

  // Deduplicate + cache GET requests per token
  const cacheKey = `${token || 'anon'}:${url}`;
  if (method === 'GET' && !noCache) {
    const cached = getCache.get(cacheKey);
    if (cached && Date.now() - cached.ts < GET_CACHE_TTL_MS) {
      return cached.data as T;
    }
    const existing = inflightGet.get(cacheKey);
    if (existing) return existing as Promise<T>;
  }

  // Any write invalidates cached GET responses so UI stays 100% fresh
  if (method !== 'GET') {
    getCache.clear();
  }

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(init.headers as Record<string, string> | undefined),
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const reqPromise = fetch(url, {
    ...init,
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  }).then(async (res) => {
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error((data as { error?: string }).error || `خطأ ${res.status}`);
    }
    if (method === 'GET' && !noCache) {
      getCache.set(cacheKey, { ts: Date.now(), data });
    }
    return data as T;
  });

  if (method === 'GET' && !noCache) {
    inflightGet.set(cacheKey, reqPromise);
    reqPromise.finally(() => inflightGet.delete(cacheKey));
  }

  return reqPromise;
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
  if (days >= 1) {
    const unit = days === 1 ? 'يوم' : days === 2 ? 'يومان' : days <= 10 ? 'أيام' : 'يوماً';
    return days === 2 ? `${prefix} ${unit}` : `${prefix} ${days} ${unit}`;
  }
  if (hours >= 1) {
    const unit = hours === 1 ? 'ساعة' : hours === 2 ? 'ساعتان' : hours <= 10 ? 'ساعات' : 'ساعة';
    return hours === 2 ? `${prefix} ${unit}` : `${prefix} ${hours} ${unit}`;
  }
  return diff >= 0 ? 'يُسلّم خلال ساعة' : 'الموعد فات للتو';
}

export const num = (n: number) => new Intl.NumberFormat('en-US').format(n);
