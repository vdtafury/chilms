import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { api, getTenantId, setTenantId, setToken } from '../api';
import { applyTheme } from '../theme';
import type { Institution, User } from '../types';

interface AuthState {
  user: User | null;
  institution: Institution | null;
  loading: boolean;
  tenantId: number | null;
  login: (email: string, password: string, institutionSlug?: string) => Promise<void>;
  logout: () => void;
  refresh: () => Promise<void>;
  selectTenant: (id: number | null) => void;
}

const Ctx = createContext<AuthState>(null as unknown as AuthState);
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [institution, setInstitution] = useState<Institution | null>(null);
  const [loading, setLoading] = useState(true);
  const [tenantId, setTenantState] = useState<number | null>(getTenantId());

  const apply = useCallback((u: User, inst: Institution | null) => {
    setUser(u);
    setInstitution(inst);
    if (u.role !== 'PLATFORM_SUPER_ADMIN' && inst?.theme) applyTheme(inst.theme);
    if (u.role === 'PLATFORM_SUPER_ADMIN' && inst?.theme) applyTheme(inst.theme);
  }, []);

  const refresh = useCallback(async () => {
    try {
      const data = await api<{ user: User; institution: Institution | null }>('/auth/me');
      apply(data.user, data.institution);
    } catch {
      setUser(null);
      setInstitution(null);
    } finally {
      setLoading(false);
    }
  }, [apply]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const login = useCallback(
    async (email: string, password: string, institutionSlug?: string) => {
      const data = await api<{ token: string; user: User; institution: Institution | null }>('/auth/login', {
        method: 'POST',
        body: { email, password, institutionSlug: institutionSlug || undefined },
        skipTenant: true,
      });
      setToken(data.token);
      // Tenant users carry their institution in the token; super admin selects manually.
      if (data.user.role !== 'PLATFORM_SUPER_ADMIN') setTenantState(null);
      apply(data.user, data.institution);
    },
    [apply],
  );

  const logout = useCallback(() => {
    setToken(null);
    setTenantId(null);
    setTenantState(null);
    setUser(null);
    setInstitution(null);
  }, []);

  const selectTenant = useCallback(
    (id: number | null) => {
      setTenantId(id);
      setTenantState(id);
      if (!id) void refresh();
    },
    [refresh],
  );

  return (
    <Ctx.Provider value={{ user, institution, loading, tenantId, login, logout, refresh, selectTenant }}>
      {children}
    </Ctx.Provider>
  );
}
