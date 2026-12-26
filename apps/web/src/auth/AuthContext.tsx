import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { api, setToken } from '../api';
import { applyTheme } from '../theme';
import type { Institute, User } from '../types';

interface AuthState {
  user: User | null;
  institute: Institute | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  refresh: () => Promise<void>;
}

const Ctx = createContext<AuthState>(null as unknown as AuthState);
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [institute, setInstitute] = useState<Institute | null>(null);
  const [loading, setLoading] = useState(true);

  const apply = useCallback((u: User, inst: Institute | null) => {
    setUser(u);
    setInstitute(inst);
    if (inst?.theme) applyTheme(inst.theme);
  }, []);

  const refresh = useCallback(async () => {
    try {
      const data = await api<{ user: User; institute: Institute | null }>('/auth/me');
      apply(data.user, data.institute);
    } catch {
      setUser(null);
      setInstitute(null);
    } finally {
      setLoading(false);
    }
  }, [apply]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const login = useCallback(
    async (email: string, password: string) => {
      const data = await api<{ token: string; user: User; institute: Institute | null }>('/auth/login', {
        method: 'POST',
        body: { email, password },
      });
      setToken(data.token);
      apply(data.user, data.institute);
    },
    [apply],
  );

  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
    setInstitute(null);
  }, []);

  return <Ctx.Provider value={{ user, institute, loading, login, logout, refresh }}>{children}</Ctx.Provider>;
}
