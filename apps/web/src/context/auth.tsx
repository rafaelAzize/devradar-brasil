import { useQueryClient } from '@tanstack/react-query';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { api, refreshSession, tokenStore } from '@/lib/api';
import type { User } from '@/lib/types';

type AuthState = {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  isStaff: boolean;
};

const AuthContext = createContext<AuthState | null>(null);
type Session = { user: User; accessToken: string };

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const queryClient = useQueryClient();

  // Restaura a sessão a partir do cookie de refresh
  useEffect(() => {
    let active = true;
    refreshSession()
      .then(async (ok) => {
        if (!ok || !active) return;
        const me = await api<{ user: User }>('/auth/me');
        if (active) setUser(me.user);
      })
      .catch(() => undefined)
      .finally(() => active && setLoading(false));
    const unsubscribe = tokenStore.subscribe((token) => {
      if (!token) setUser(null);
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const applySession = useCallback(
    (session: Session) => {
      tokenStore.set(session.accessToken);
      setUser(session.user);
      queryClient.invalidateQueries();
    },
    [queryClient],
  );

  const login = useCallback(
    async (email: string, password: string) => {
      applySession(await api<Session>('/auth/login', { method: 'POST', body: { email, password } }));
    },
    [applySession],
  );

  const register = useCallback(
    async (name: string, email: string, password: string) => {
      applySession(await api<Session>('/auth/register', { method: 'POST', body: { name, email, password } }));
    },
    [applySession],
  );

  const logout = useCallback(async () => {
    await api('/auth/logout', { method: 'POST' }).catch(() => undefined);
    tokenStore.set(null);
    setUser(null);
    queryClient.clear();
  }, [queryClient]);

  const value = useMemo(
    () => ({ user, loading, login, register, logout, isStaff: user?.role === 'ADMIN' || user?.role === 'MODERATOR' }),
    [user, loading, login, register, logout],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth fora do AuthProvider');
  return ctx;
}
