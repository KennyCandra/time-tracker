import { StyleSheet, View } from 'react-native';

import type { TimeEntry } from '@/api/types';
import { Card } from '@/components/Card';
import { Text } from '@/components/Text';
import { WeekSwitcher } from '@/components/WeekSwitcher';
import { formatDuration, type DayRange } from '@/lib/format';
import { useTheme } from '@/theme/ThemeProvider';
import { radius } from '@/theme/tokens';

interface WeekSummaryProps {
  range: DayRange;
  offset: number;
  onChangeOffset: (offset: number) => void;
  entries: TimeEntry[];
  weeklyTargetHours: number | undefined;
}

/**
 * Totals for the selected week. These are display sums of each entry's server-calculated
 * `metrics`; no business rule is evaluated here.
 */
export function WeekSummary({ range, offset, onChangeOffset, entries, weeklyTargetHours }: WeekSummaryProps) {
  const { colors } = useTheme();
  const sum = (pick: (entry: TimeEntry) => number) => entries.reduce((total, entry) => total + pick(entry), 0);

  const worked = sum((entry) => entry.metrics.workedMinutes);
  const overtime = sum((entry) => entry.metrics.overtimeMinutes);
  const breaks = sum((entry) => entry.metrics.breakMinutes);
  const lateDays = entries.filter((entry) => entry.metrics.lateMinutes > 0).length;
  const progress = weeklyTargetHours ? Math.min(1, worked / (weeklyTargetHours * 60)) : 0;

  return (
    <Card style={styles.card}>
      <WeekSwitcher range={range} offset={offset} onChange={onChangeOffset} />
      <View style={styles.total}>
        <Text variant="numLarge">{formatDuration(worked)}</Text>
        {weeklyTargetHours !== undefined && (
          <Text variant="label" tone="secondary">
            of {weeklyTargetHours} h target
          </Text>
        )}
      </View>
      <View
        accessibilityRole="progressbar"
        accessibilityValue={{ min: 0, max: 100, now: Math.round(progress * 100) }}
        style={[styles.track, { backgroundColor: colors.border }]}
      >
        <View style={[styles.fill, { width: `${progress * 100}%`, backgroundColor: colors.primary }]} />
      </View>
      <View style={styles.stats}>
        <Stat label="Overtime" value={overtime > 0 ? `+${formatDuration(overtime)}` : '—'} highlight={overtime > 0} />
        <Stat label="Breaks" value={breaks > 0 ? formatDuration(breaks) : '—'} />
        <Stat label="Late" value={lateDays === 0 ? 'Never' : `${lateDays} ${lateDays === 1 ? 'day' : 'days'}`} />
      </View>
    </Card>
  );
}

function Stat({ label, value, highlight = false }: { label: string; value: string; highlight?: boolean }) {
  return (
    <View style={styles.stat}>
      <Text variant="small" tone="secondary">
        {label}
      </Text>
      <Text variant="numMedium" tone={highlight ? 'break' : 'default'}>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.xl,
    gap: 12,
    paddingHorizontal: 18,
    paddingVertical: 16,
  },
  total: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
  },
  track: {
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: 4,
  },
  stats: {
    flexDirection: 'row',
    gap: 8,
  },
  stat: {
    flex: 1,
    gap: 2,
  },
});
