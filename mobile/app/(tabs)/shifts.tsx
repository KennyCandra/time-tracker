import { useQueryClient } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { queryKeys, useMyShifts } from '@/api/hooks';
import { EmptyState } from '@/components/EmptyState';
import { Screen } from '@/components/Screen';
import { Text } from '@/components/Text';
import { WeekSwitcher } from '@/components/WeekSwitcher';
import { ShiftRow } from '@/features/shifts/ShiftRow';
import { TodayShiftCard } from '@/features/shifts/TodayShiftCard';
import { formatHours, spanMinutes, toLocalDay, weekRange } from '@/lib/format';
import { usePullToRefresh } from '@/lib/usePullToRefresh';

export default function ShiftsScreen() {
  const [weekOffset, setWeekOffset] = useState(0);
  const range = useMemo(() => weekRange(weekOffset), [weekOffset]);
  const shifts = useMyShifts(range);
  const queryClient = useQueryClient();
  // Refreshing every shift query also re-syncs the shift reminders.
  const pull = usePullToRefresh(() => queryClient.invalidateQueries({ queryKey: queryKeys.myShifts }));

  const today = toLocalDay(new Date());
  const all = shifts.data ?? [];
  const todayShift = all.find((shift) => !shift.cancelledAt && toLocalDay(shift.plannedStart) === today);
  const others = all.filter((shift) => shift !== todayShift);
  const plannedMinutes = all
    .filter((shift) => !shift.cancelledAt)
    .reduce((sum, shift) => sum + spanMinutes(shift.plannedStart, shift.plannedEnd), 0);

  return (
    <Screen {...pull}>
      <View style={styles.header}>
        <Text variant="title" accessibilityRole="header">
          Shifts
        </Text>
        <Text tone="secondary">{shifts.data ? `${formatHours(plannedMinutes)} planned` : ' '}</Text>
      </View>

      <WeekSwitcher range={range} offset={weekOffset} onChange={setWeekOffset} />

      {shifts.isPending ? (
        <ActivityIndicator style={styles.loading} />
      ) : shifts.isError ? (
        <EmptyState
          icon="alert"
          title="Could not load shifts"
          message={shifts.error.message}
          action={{ label: 'Try again', onPress: () => shifts.refetch() }}
        />
      ) : all.length === 0 ? (
        <EmptyState icon="calendar" title="No shifts this week" message="Shifts your manager plans will appear here." />
      ) : (
        <>
          {todayShift && <TodayShiftCard shift={todayShift} />}
          {others.length > 0 && (
            <View style={styles.list}>
              {todayShift && (
                <Text variant="label" tone="secondary">
                  Rest of the week
                </Text>
              )}
              {others.map((shift) => (
                <ShiftRow key={shift.id} shift={shift} />
              ))}
            </View>
          )}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    gap: 4,
  },
  loading: {
    marginTop: 40,
  },
  list: {
    gap: 10,
  },
});
