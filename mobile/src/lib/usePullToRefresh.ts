import { useState } from 'react';

/**
 * Spinner state for a user-initiated pull to refresh. Unlike `isRefetching`, it stays false during
 * background refetches (polling, returning to the foreground), so the spinner only shows when pulled.
 */
export function usePullToRefresh(refresh: () => Promise<unknown>) {
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = () => {
    setRefreshing(true);
    refresh().finally(() => setRefreshing(false));
  };

  return { refreshing, onRefresh };
}
