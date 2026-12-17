import { useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, RefreshControl, StyleSheet, View } from 'react-native';

import { useEntryHistory, useMe, useMyEntries } from '@/api/hooks';
import type { TimeEntry } from '@/api/types';
import { EmptyState } from '@/components/EmptyState';
import { Screen, screenPadding } from '@/components/Screen';
import { SegmentedControl } from '@/components/SegmentedControl';
import { Text } from '@/components/Text';
import { EntryCard } from '@/features/history/EntryCard';
import { WeekSummary } from '@/features/history/WeekSummary';
import { weekRange } from '@/lib/format';
import { usePullToRefresh } from '@/lib/usePullToRefresh';
import { useTheme } from '@/theme/ThemeProvider';

type HistoryView = 'week' | 'all';

const VIEWS = [
  { value: 'week', label: 'Week' },
  { value: 'all', label: 'All' },
] as const;

export default function HistoryScreen() {
  const { colors } = useTheme();
  const [view, setView] = useState<HistoryView>('week');
  const [weekOffset, setWeekOffset] = useState(0);
  const range = useMemo(() => weekRange(weekOffset), [weekOffset]);

  const me = useMe();
  const week = useMyEntries(range);
  // Only fetched once the "All" view is opened.
  const history = useEntryHistory(view === 'all');

  const active = view === 'week' ? week : history;
  const entries: TimeEntry[] =
    view === 'week' ? (week.data?.items ?? []) : (history.data?.pages.flatMap((page) => page.items) ?? []);
  const pull = usePullToRefresh(() => active.refetch());

  const header = (
    <View style={styles.header}>
      <View style={styles.titleRow}>
        <Text variant="title" accessibilityRole="header">
          History
        </Text>
        <SegmentedControl label="Range" options={VIEWS} value={view} onChange={setView} style={styles.viewSwitch} />
      </View>
      {view === 'week' && (
        <WeekSummary
          range={range}
          offset={weekOffset}
          onChangeOffset={setWeekOffset}
          entries={entries}
          weeklyTargetHours={me.data?.weeklyTargetHours}
        />
      )}
    </View>
  );

  const empty = active.isPending ? (
    <ActivityIndicator style={styles.loading} />
  ) : active.isError ? (
    <EmptyState
      icon="alert"
      title="Could not load your entries"
      message={active.error.message}
      action={{ label: 'Try again', onPress: () => active.refetch() }}
    />
  ) : (
    <EmptyState
      icon="list"
      title={view === 'week' ? 'No entries this week' : 'No entries yet'}
      message="Clock in from the Clock tab and your time will show up here."
    />
  );

  return (
    <Screen scroll={false}>
      <FlatList
        data={entries}
        keyExtractor={(entry) => entry.id}
        renderItem={({ item }) => <EntryCard entry={item} />}
        ListHeaderComponent={header}
        ListEmptyComponent={empty}
        ListFooterComponent={history.isFetchingNextPage ? <ActivityIndicator style={styles.footer} /> : undefined}
        onEndReached={() => {
          if (view === 'all' && history.hasNextPage && !history.isFetchingNextPage) history.fetchNextPage();
        }}
        onEndReachedThreshold={0.5}
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl {...pull} tintColor={colors.textMuted} />}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    ...screenPadding,
    gap: 10,
  },
  header: {
    gap: 14,
    marginBottom: 4,
  },
  titleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  viewSwitch: {
    width: 150,
  },
  loading: {
    marginTop: 40,
  },
  footer: {
    marginVertical: 16,
  },
});
