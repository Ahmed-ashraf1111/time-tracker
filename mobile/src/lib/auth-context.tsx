import * as SecureStore from 'expo-secure-store';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';

import { api, setAccessToken, setUnauthorizedHandler } from '@/lib/api';

const TOKEN_KEY = 'tt_access_token';
const EXPIRES_KEY = 'tt_expires_at';

type Session = {
  accessToken: string;
  expiresAt: number;
};

type LoginResponse = {
  accessToken: string;
  refreshToken: string;
  expiresAt: number;
};

type AuthContextValue = {
  ready: boolean;
  signedIn: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  forgotPassword: (email: string) => Promise<void>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used inside AuthProvider');
  return value;
}

function isExpired(expiresAt: number) {
  return expiresAt * 1000 <= Date.now();
}

// Holds the session, restores it on app start, and signs out when the token expires.
export function AuthProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearSession = useCallback(async () => {
    if (timer.current) clearTimeout(timer.current);
    setAccessToken(null);
    setSession(null);
    await SecureStore.deleteItemAsync(TOKEN_KEY);
    await SecureStore.deleteItemAsync(EXPIRES_KEY);
  }, []);

  const startSession = useCallback(
    async (next: Session) => {
      if (timer.current) clearTimeout(timer.current);
      setAccessToken(next.accessToken);
      setSession(next);
      await SecureStore.setItemAsync(TOKEN_KEY, next.accessToken);
      await SecureStore.setItemAsync(EXPIRES_KEY, String(next.expiresAt));

      const msLeft = next.expiresAt * 1000 - Date.now();
      timer.current = setTimeout(() => {
        clearSession();
      }, Math.max(msLeft, 0));
    },
    [clearSession]
  );

  useEffect(() => {
    setUnauthorizedHandler(() => {
      clearSession();
    });
    return () => setUnauthorizedHandler(null);
  }, [clearSession]);

  useEffect(() => {
    (async () => {
      try {
        const token = await SecureStore.getItemAsync(TOKEN_KEY);
        const expires = await SecureStore.getItemAsync(EXPIRES_KEY);
        if (token && expires && !isExpired(Number(expires))) {
          await startSession({ accessToken: token, expiresAt: Number(expires) });
        } else {
          await clearSession();
        }
      } finally {
        setReady(true);
      }
    })();
  }, [startSession, clearSession]);

  const login = useCallback(
    async (email: string, password: string) => {
      const data = await api<LoginResponse>('/auth/login', {
        method: 'POST',
        body: { email, password },
        auth: false,
      });
      await startSession({ accessToken: data.accessToken, expiresAt: data.expiresAt });
    },
    [startSession]
  );

  const register = useCallback(
    async (name: string, email: string, password: string) => {
      await api('/auth/register', { method: 'POST', body: { name, email, password }, auth: false });
      await login(email, password);
    },
    [login]
  );

  const forgotPassword = useCallback(async (email: string) => {
    await api('/auth/forgot-password', { method: 'POST', body: { email }, auth: false });
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      ready,
      signedIn: session !== null,
      login,
      register,
      forgotPassword,
      logout: clearSession,
    }),
    [ready, session, login, register, forgotPassword, clearSession]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}