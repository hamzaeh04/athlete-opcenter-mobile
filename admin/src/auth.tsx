import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { api, ApiError, hasSession, signIn as apiSignIn, signOut as apiSignOut } from './api.ts';

export interface Admin {
  id: string;
  email: string;
  role: 'admin';
}

interface AuthState {
  admin: Admin | null;
  /** True until the stored session has been checked. */
  loading: boolean;
  signIn(email: string, password: string): Promise<void>;
  signOut(): Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [admin, setAdmin] = useState<Admin | null>(null);
  const [loading, setLoading] = useState(true);

  const loadAdmin = useCallback(async () => {
    try {
      setAdmin(await api<Admin>('/v1/admin/me'));
    } catch (error) {
      setAdmin(null);
      // An athlete account can sign in to the API but not to the panel.
      if (error instanceof ApiError && error.status === 403) {
        await apiSignOut();
        throw new ApiError(403, 'This account is not an admin account.');
      }
      throw error;
    }
  }, []);

  useEffect(() => {
    hasSession()
      .then((signedIn) => (signedIn ? loadAdmin() : undefined))
      .catch(() => undefined)
      .finally(() => setLoading(false));
  }, [loadAdmin]);

  const value = useMemo<AuthState>(
    () => ({
      admin,
      loading,
      async signIn(email, password) {
        await apiSignIn(email, password);
        await loadAdmin();
      },
      async signOut() {
        await apiSignOut();
        setAdmin(null);
      },
    }),
    [admin, loading, loadAdmin],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
