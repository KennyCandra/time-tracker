import { StyleSheet, View } from 'react-native';

import type { Shift } from '@/api/types';
import { Text } from '@/components/Text';
import { formatHours, formatTimeRange, spanMinutes } from '@/lib/format';
import { useTheme } from '@/theme/ThemeProvider';
import { radius } from '@/theme/tokens';

function progressLabel(shift: Shift, now: number): string {
  if (now < Date.parse(shift.plannedStart)) return 'Upcoming';
  if (now <= Date.parse(shift.plannedEnd)) return 'In progress';
  return 'Finished';
}

/** The highlighted "Today" card from MobileShifts.dc.html. */
export function TodayShiftCard({ shift }: { shift: Shift }) {
  const { colors } = useTheme();
  const details = [formatHours(spanMinutes(shift.plannedStart, shift.plannedEnd)), shift.location].filter(Boolean);

  return (
    <View style={[styles.card, { backgroundColor: colors.primary }]}>
      <View style={styles.top}>
        <Text variant="overline" style={{ color: colors.onAccentMuted }}>
          Today
        </Text>
        <View style={styles.status}>
          <Text variant="small" tone="onAccent">
            {progressLabel(shift, Date.now())}
          </Text>
        </View>
      </View>
      <Text variant="numLarge" tone="onAccent">
        {formatTimeRange(shift.plannedStart, shift.plannedEnd)}
      </Text>
      <Text variant="label" style={{ color: colors.onAccentMuted }}>
        {details.join(' · ')}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.xl,
    padding: 18,
    gap: 10,
  },
  top: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  status: {
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderRadius: radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
});
