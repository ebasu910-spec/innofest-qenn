import {createContext, useContext, useEffect, useState, type ReactNode} from 'react';
import {apiFetch, setInMemoryAuthToken} from '../lib/api.ts';
import type {UserPublic} from '../shared/types.ts';

interface AuthContextValue {
  user: UserPublic | null;
  loading: boolean;
  setSession: (user: UserPublic | null, token?: string | null) => void;
  refreshSession: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({children}: {children: ReactNode}) {
  const [user, setUser] = useState<UserPublic | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshSession = async () => {
    try {
      const data = await apiFetch<{user: UserPublic | null}>('/api/auth/session');
      setUser(data.user);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void refreshSession();
  }, []);

  const setSession = (nextUser: UserPublic | null, token?: string | null) => {
    if (token !== undefined) {
      setInMemoryAuthToken(token);
    }
    setUser(nextUser);
  };

  const logout = async () => {
    try {
      await apiFetch('/api/auth/logout', {method: 'POST'});
    } catch {
      // ignore network error on logout
    }
    setInMemoryAuthToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{user, loading, setSession, refreshSession, logout}}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
