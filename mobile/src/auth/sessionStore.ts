import * as SecureStore from 'expo-secure-store';

import type { Session } from '@/api/types';

const STORAGE_KEY = 'session';

type Listener = () => void;

let current: Session | null = null;
const listeners = new Set<Listener>();

/**
 * The single source of truth for the signed-in session. The API client reads and refreshes it,
 * React subscribes to it through `useSyncExternalStore`, and every change is persisted to SecureStore.
 */
export const sessionStore = {
  get: (): Session | null => current,

  async set(session: Session | null): Promise<void> {
    current = session;
    listeners.forEach((listener) => listener());
    if (session) await SecureStore.setItemAsync(STORAGE_KEY, JSON.stringify(session));
    else await SecureStore.deleteItemAsync(STORAGE_KEY);
  },

  /** Loads the persisted session on launch. A corrupt value is treated as signed out. */
  async restore(): Promise<void> {
    const raw = await SecureStore.getItemAsync(STORAGE_KEY);
    try {
      current = raw ? (JSON.parse(raw) as Session) : null;
    } catch {
      current = null;
    }
    listeners.forEach((listener) => listener());
  },

  subscribe(listener: Listener): () => void {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
};
