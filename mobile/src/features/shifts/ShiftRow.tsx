import { StyleSheet, View } from 'react-native';

import type { Shift } from '@/api/types';
import { Badge } from '@/components/Badge';
import { Card } from '@/components/Card';
import { Text } from '@/components/Text';
import { formatDayOfMonth, formatHours, formatTimeRange, formatWeekday, spanMinutes } from '@/lib/format';
import { useTheme } from '@/theme/ThemeProvider';
import { fonts, radius } from '@/theme/tokens';

export function ShiftRow({ shift }: { shift: Shift }) {
  const { colors } = useTheme();
  const cancelled = shift.cancelledAt !== null;

  return (
    <Card style={[styles.row, cancelled && styles.cancelled]}>
      <View style={[styles.day, { backgroundColor: colors.surfaceMuted }]}>
        <Text style={[styles.weekday, { color: colors.textSecondary }]}>{formatWeekday(shift.plannedStart)}</Text>
        <Text style={styles.date}>{formatDayOfMonth(shift.plannedStart)}</Text>
      </View>
      <View style={styles.body}>
        <Text
          variant="numMedium"
          tone={cancelled ? 'secondary' : 'default'}
          style={cancelled && styles.struck}
        >
          {formatTimeRange(shift.plannedStart, shift.plannedEnd)}
        </Text>
        {shift.location && (
          <Text variant="caption" tone="secondary">
            {shift.location}
          </Text>
        )}
      </View>
      {cancelled ? (
        <Badge label="Cancelled" tone="danger" />
      ) : (
        <Text variant="numSmall" tone="secondary">
          {formatHours(spanMinutes(shift.plannedStart, shift.plannedEnd))}
        </Text>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  cancelled: {
    opacity: 0.75,
  },
  day: {
    width: 48,
    height: 52,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  weekday: {
    fontFamily: fonts.semibold,
    fontSize: 11,
  },
  date: {
    fontFamily: fonts.numBold,
    fontSize: 19,
  },
  body: {
    flex: 1,
    gap: 2,
  },
  struck: {
    textDecorationLine: 'line-through',
  },
});
