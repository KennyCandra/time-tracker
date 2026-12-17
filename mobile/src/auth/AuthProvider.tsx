import { useQueryClient } from '@tanstack/react-query';
import { createContext, useContext, useEffect, useMemo, useState, useSyncExternalStore, type ReactNode } from 'react';

import { cancelShiftReminders } from '@/lib/reminders';

import { sessionStore } from './sessionStore';

interface AuthValue {
  isRestoring: boolean;
  isSignedIn: boolean;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthValue | null>(null);

/**
 * Exposes whether a session exists. Signing in happens through the auth mutations in `api/hooks`,
 * which write to the session store; the API client clears it when a refresh fails.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const session = useSyncExternalStore(sessionStore.subscribe, sessionStore.get);
  const [isRestoring, setIsRestoring] = useState(true);
  const isSignedIn = session !== null;

  useEffect(() => {
    sessionStore.restore().finally(() => setIsRestoring(false));
  }, []);

  // Whatever ended the session (logout or a failed refresh), drop the previous user's data.
  useEffect(() => {
    if (isRestoring || isSignedIn) return;
    queryClient.clear();
    cancelShiftReminders();
  }, [isRestoring, isSignedIn, queryClient]);

  const value = useMemo(
    () => ({ isRestoring, isSignedIn, signOut: () => sessionStore.set(null) }),
    [isRestoring, isSignedIn],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used inside AuthProvider');
  return value;
}
