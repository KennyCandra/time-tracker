import { router } from 'expo-router';
import { useMemo } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, View } from 'react-native';

import { useClockIn, useClockOut, useCurrentStatus, useEndBreak, useMe, useMyEntries, useStartBreak } from '@/api/hooks';
import { Avatar } from '@/components/Avatar';
import { Button } from '@/components/Button';
import { EmptyState } from '@/components/EmptyState';
import { Notice } from '@/components/Notice';
import { Screen } from '@/components/Screen';
import { Text } from '@/components/Text';
import { BreakRuleNotice } from '@/features/clock/BreakRuleNotice';
import { ClockCard, type ClockMode } from '@/features/clock/ClockCard';
import { elapsedSeconds, liveWorkedSeconds, useServerNow } from '@/features/clock/liveTimer';
import { summarizeToday } from '@/features/clock/today';
import { formatDayLong, formatStopwatch, greeting, spanMinutes, toLocalDay } from '@/lib/format';
import { usePullToRefresh } from '@/lib/usePullToRefresh';

export default function ClockScreen() {
  const status = useCurrentStatus();
  const day = toLocalDay(new Date());
  const todayRange = useMemo(() => ({ from: day, to: day }), [day]);
  const todayEntries = useMyEntries(todayRange);
  const me = useMe();

  const clockIn = useClockIn();
  const clockOut = useClockOut();
  const startBreak = useStartBreak();
  const endBreak = useEndBreak();

  const entry = status.data?.entry ?? null;
  const runningBreak = status.data?.runningBreak ?? null;
  const mode: ClockMode = !entry ? 'out' : runningBreak ? 'break' : 'working';
  const now = useServerNow(status.data?.serverTime, status.dataUpdatedAt, mode !== 'out');
  const pull = usePullToRefresh(() => Promise.all([status.refetch(), todayEntries.refetch()]));

  if (status.isPending) {
    return (
      <Screen scroll={false}>
        <ActivityIndicator style={styles.loading} />
      </Screen>
    );
  }
  if (status.isError) {
    return (
      <Screen scroll={false}>
        <EmptyState
          icon="alert"
          title="Could not load your status"
          message={status.error.message}
          action={{ label: 'Try again', onPress: () => status.refetch() }}
        />
      </Screen>
    );
  }

  const { todayShift, breakRules, breakCheck } = status.data;
  const today = summarizeToday(todayEntries.data?.items ?? [], entry);
  // Today's total: the API's worked minutes for finished entries, plus the live open entry.
  const workedSeconds = today.closedMinutes * 60 + (entry ? liveWorkedSeconds(entry, now) : 0);
  const plannedMinutes =
    entry?.metrics.plannedMinutes ?? (todayShift ? spanMinutes(todayShift.plannedStart, todayShift.plannedEnd) : null);

  const statusText =
    mode === 'break'
      ? 'On break'
      : mode === 'working'
        ? ['Clocked in', entry?.shift?.location].filter(Boolean).join(' · ')
        : 'Clocked out';

  const mutations = [clockIn, clockOut, startBreak, endBreak];
  const actionError = mutations
    .filter((mutation) => mutation.error)
    .sort((a, b) => b.submittedAt - a.submittedAt)[0]?.error;
  const busy = mutations.some((mutation) => mutation.isPending);

  const handleClockIn = () => {
    clockOut.reset();
    clockIn.mutate();
  };
  const confirmClockOut = () =>
    Alert.alert('Clock out?', 'This ends your work time for this session.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Clock out', style: 'destructive', onPress: () => clockOut.mutate() },
    ]);

  const profile = me.data;

  return (
    <Screen {...pull}>
      <View style={styles.header}>
        <View style={styles.greeting}>
          <Text variant="caption" tone="secondary">
            {formatDayLong(new Date())}
          </Text>
          <Text variant="heading">
            {greeting()}
            {profile ? `, ${profile.name.split(' ')[0]}` : ''}
          </Text>
        </View>
        {profile && (
          <Pressable accessibilityRole="button" accessibilityLabel="Open profile" onPress={() => router.navigate('/profile')}>
            <Avatar name={profile.name} url={profile.avatarUrl} />
          </Pressable>
        )}
      </View>

      <ClockCard
        mode={mode}
        status={statusText}
        workedSeconds={workedSeconds}
        plannedMinutes={plannedMinutes}
        todayShift={entry?.shift ?? todayShift}
        unscheduled={entry?.unscheduled ?? false}
        today={today}
      />

      {entry && breakCheck ? (
        <BreakRuleNotice phase="live" check={breakCheck} rules={breakRules} breakMinutes={entry.metrics.breakMinutes} />
      ) : clockOut.data ? (
        <BreakRuleNotice
          phase="done"
          check={clockOut.data.breakCheck}
          workedMinutes={clockOut.data.entry.metrics.workedMinutes}
          breakMinutes={clockOut.data.entry.metrics.breakMinutes}
        />
      ) : (
        <BreakRuleNotice phase="idle" rules={breakRules} />
      )}

      <View style={styles.actions}>
        {actionError && <Notice tone="danger" message={actionError.message} />}
        {mode === 'out' && <Button label="Clock in" onPress={handleClockIn} loading={clockIn.isPending} />}
        {mode === 'working' && entry && (
          <View style={styles.row}>
            <Button
              label="Start break"
              variant="breakOutline"
              onPress={() => startBreak.mutate(entry.id)}
              loading={startBreak.isPending}
              disabled={busy}
              style={styles.flex}
            />
            <Button
              label="Clock out"
              variant="ink"
              onPress={confirmClockOut}
              loading={clockOut.isPending}
              disabled={busy}
              style={styles.flex}
            />
          </View>
        )}
        {mode === 'break' && runningBreak && (
          <Button
            label={`End break · ${formatStopwatch(elapsedSeconds(runningBreak.startAt, now))}`}
            variant="break"
            onPress={() => endBreak.mutate(runningBreak.id)}
            loading={endBreak.isPending}
          />
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  greeting: {
    flex: 1,
    gap: 2,
  },
  actions: {
    marginTop: 'auto',
    gap: 10,
  },
  row: {
    flexDirection: 'row',
    gap: 10,
  },
  flex: {
    flex: 1,
  },
});
