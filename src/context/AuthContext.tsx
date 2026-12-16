import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  AuthSession,
  completePkceCallback,
  decodeJwtPayload,
  hydrateUserProfile,
  loadAuthSession,
  loadCachedUser,
  loginWithJwt,
  loginWithPassword,
  refreshAccessToken,
  saveAuthSession,
  startPkceLogin,
} from '../api/auth';
import {
  registerSessionExpiredHandler,
  registerTokenRefreshHandler,
  setClientAccessToken,
} from '../api/client';
import {
  clearPersistedCache,
  hydrateQueryCache,
  persistQueryCache,
  prefetchCoreStudentData,
} from '../api/queryClient';
import type { CourseEnrollmentDetail, UserProfile } from '../types/dhi';

export interface ActiveAcademicContext {
  academicYear: string;
  termNumber: string;
  termName: string;
  scheme: string;
  section: string;
  deptId: string;
  degreeId: string;
  degreeBatch: string;
}

interface AuthContextValue {
  session: AuthSession | null;
  user: UserProfile | null;
  activeContext: ActiveAcademicContext | null;
  setActiveTerm: (term: CourseEnrollmentDetail) => void;
  isHydrating: boolean;
  signInWithPassword: (username: string, password: string) => Promise<void>;
  signInWithJwt: (token: string, refreshToken?: string) => Promise<void>;
  signInWithPkce: () => Promise<void>;
  handlePkceRedirect: (code: string, state: string) => Promise<void>;
  signOut: () => void;
  refreshAllCache: () => Promise<void>;
  tokenExpiresAt: number | null;
  sessionNotice: string | null;
  clearSessionNotice: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const queryClient = useQueryClient();
  const [session, setSession] = useState<AuthSession | null>(() => loadAuthSession());
  const [user, setUser] = useState<UserProfile | null>(() => loadCachedUser());
  const [selectedTerm, setSelectedTerm] = useState<CourseEnrollmentDetail | null>(null);
  const [isHydrating, setIsHydrating] = useState<boolean>(false);
  const [sessionNotice, setSessionNotice] = useState<string | null>(null);

  const signOut = useCallback(() => {
    if (user?.id) {
      clearPersistedCache(user.id);
    }
    queryClient.clear();
    saveAuthSession(null);
    setSession(null);
    setUser(null);
    setSelectedTerm(null);
  }, [queryClient, user?.id]);

  // Register silent 401 refresh + automatic session-expiry sign-out handlers
  useEffect(() => {
    registerTokenRefreshHandler(async () => {
      const current = loadAuthSession();
      if (!current?.refreshToken) return null;
      const refreshed = await refreshAccessToken(current.refreshToken);
      if (refreshed) {
        setSession(refreshed);
        return refreshed.accessToken;
      }
      return null;
    });

    registerSessionExpiredHandler((reason) => {
      setSessionNotice(reason || 'Your session expired. Please sign in again.');
      signOut();
    });

    return () => {
      registerTokenRefreshHandler(null);
      registerSessionExpiredHandler(null);
    };
  }, [signOut]);

  // Proactively keep JWT alive in background while tab is open, or sign out cleanly if expired without refresh
  useEffect(() => {
    if (!session) return;

    const checkAndRefresh = async () => {
      const current = loadAuthSession();
      if (!current) return;
      const exp = current.expiresAt ?? 0;
      if (exp && exp - Date.now() < 90_000) {
        if (current.refreshToken) {
          const refreshed = await refreshAccessToken(current.refreshToken);
          if (refreshed) {
            setSession(refreshed);
            return;
          }
        }
        // Only force sign-out on startup/check if token is actually already expired
        if (exp <= Date.now()) {
          setSessionNotice('Your session expired. Please sign in again.');
          signOut();
        }
      }
    };

    checkAndRefresh();
    const interval = window.setInterval(checkAndRefresh, 3 * 60 * 1000);
    return () => window.clearInterval(interval);
  }, [session?.accessToken, session?.refreshToken, signOut]);

  // Hydrate cache only if not already hydrated, and prefetch only missing core data
  useEffect(() => {
    if (!session) return;
    setClientAccessToken(session.accessToken);

    if (user?.id) {
      if (queryClient.getQueryCache().getAll().length === 0) {
        hydrateQueryCache(queryClient, user.id);
      }
      prefetchCoreStudentData(queryClient, user, false);
    } else {
      setIsHydrating(true);
      hydrateUserProfile()
        .then((u) => {
          setUser(u);
          hydrateQueryCache(queryClient, u.id);
          prefetchCoreStudentData(queryClient, u, false);
        })
        .catch(async () => {
          // Try refreshing once before clearing session
          if (session.refreshToken) {
            const refreshed = await refreshAccessToken(session.refreshToken);
            if (refreshed) {
              setSession(refreshed);
              const u = await hydrateUserProfile();
              setUser(u);
              hydrateQueryCache(queryClient, u.id);
              prefetchCoreStudentData(queryClient, u, false);
              return;
            }
          }
          saveAuthSession(null);
          setSession(null);
          setUser(null);
        })
        .finally(() => setIsHydrating(false));
    }
  }, [session?.accessToken]);

  // Persist query cache automatically when queries succeed (debounced)
  useEffect(() => {
    if (!user?.id) return;
    let timer: number | undefined;
    const unsubscribe = queryClient.getQueryCache().subscribe((event) => {
      if (event?.type === 'updated' && event.query.state.status === 'success') {
        window.clearTimeout(timer);
        timer = window.setTimeout(() => {
          persistQueryCache(queryClient, user.id);
        }, 400);
      }
    });
    return () => {
      window.clearTimeout(timer);
      unsubscribe();
    };
  }, [queryClient, user?.id]);

  const finishAuth = useCallback(
    (newSession: AuthSession, newUser: UserProfile) => {
      setSessionNotice(null);
      setSession(newSession);
      setUser(newUser);
      setSelectedTerm(null);
      hydrateQueryCache(queryClient, newUser.id);
      prefetchCoreStudentData(queryClient, newUser, false);
    },
    [queryClient]
  );

  const signInWithPasswordFn = useCallback(
    async (username: string, password: string) => {
      const { session: s, user: u } = await loginWithPassword(username, password);
      finishAuth(s, u);
    },
    [finishAuth]
  );

  const signInWithJwtFn = useCallback(
    async (token: string, refreshToken?: string) => {
      const { session: s, user: u } = await loginWithJwt(token, refreshToken);
      finishAuth(s, u);
    },
    [finishAuth]
  );

  const signInWithPkceFn = useCallback(async () => {
    await startPkceLogin();
  }, []);

  const handlePkceRedirectFn = useCallback(
    async (code: string, state: string) => {
      const { session: s, user: u } = await completePkceCallback(code, state);
      finishAuth(s, u);
    },
    [finishAuth]
  );

  const clearSessionNotice = useCallback(() => setSessionNotice(null), []);

  const refreshAllCache = useCallback(async () => {
    await queryClient.invalidateQueries();
    if (user) {
      await prefetchCoreStudentData(queryClient, user, true);
      persistQueryCache(queryClient, user.id);
    }
  }, [queryClient, user]);

  const activeContext = useMemo<ActiveAcademicContext | null>(() => {
    if (!user) return null;
    if (selectedTerm) {
      return {
        academicYear: selectedTerm.academicYear || user.academicYear,
        termNumber: selectedTerm.termNumber || user.termNumber,
        termName: selectedTerm.termName || `Sem ${selectedTerm.termNumber}`,
        scheme: selectedTerm.scheme || user.scheme,
        section: selectedTerm.section || user.section,
        deptId: selectedTerm.deptId || user.deptId,
        degreeId: user.degreeId,
        degreeBatch: selectedTerm.degreeBatch || user.degreeBatch,
      };
    }
    return {
      academicYear: user.academicYear,
      termNumber: user.termNumber,
      termName: user.termName || `Sem ${user.termNumber}`,
      scheme: user.scheme,
      section: user.section,
      deptId: user.deptId,
      degreeId: user.degreeId,
      degreeBatch: user.degreeBatch,
    };
  }, [user, selectedTerm]);

  const tokenExpiresAt = useMemo(() => {
    if (!session?.accessToken) return null;
    if (session.expiresAt) return session.expiresAt;
    const claims = decodeJwtPayload(session.accessToken);
    return claims?.exp ? claims.exp * 1000 : null;
  }, [session]);

  return (
    <AuthContext.Provider
      value={{
        session,
        user,
        activeContext,
        setActiveTerm: setSelectedTerm,
        isHydrating,
        signInWithPassword: signInWithPasswordFn,
        signInWithJwt: signInWithJwtFn,
        signInWithPkce: signInWithPkceFn,
        handlePkceRedirect: handlePkceRedirectFn,
        signOut,
        refreshAllCache,
        tokenExpiresAt,
        sessionNotice,
        clearSessionNotice,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
