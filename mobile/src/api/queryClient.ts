import { focusManager, QueryClient } from '@tanstack/react-query';
import { AppState } from 'react-native';

import { ApiError } from './client';

/** React Native has no window focus: refetch stale queries when the app returns to the foreground. */
focusManager.setEventListener((onFocus) => {
  const subscription = AppState.addEventListener('change', (state) => onFocus(state === 'active'));
  return () => subscription.remove();
});

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      // Client errors (validation, auth, not found) will not succeed on a retry.
      retry: (failureCount, error) => !(error instanceof ApiError && error.status >= 400 && error.status < 500) && failureCount < 2,
    },
  },
});
