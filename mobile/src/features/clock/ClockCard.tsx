import { StyleSheet, View } from 'react-native';

import type { Shift } from '@/api/types';
import { Badge } from '@/components/Badge';
import { ProgressRing } from '@/components/ProgressRing';
import { Text } from '@/components/Text';
import { formatClock, formatHours, formatTimeRange, spanMinutes } from '@/lib/format';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, type Palette } from '@/theme/tokens';

import type { TodaySummary } from './today';

export type ClockMode = 'out' | 'working' | 'break';

const modeColors: Record<ClockMode, { pillBg: keyof Palette; pillFg: keyof Palette; ring: keyof Palette }> = {
  out: { pillBg: 'surfaceMuted', pillFg: 'textSecondary', ring: 'ringIdle' },
  working: { pillBg: 'primarySoft', pillFg: 'primary', ring: 'primary' },
  break: { pillBg: 'breakSoft', pillFg: 'breakTone', ring: 'breakTone' },
};

interface ClockCardProps {
  mode: ClockMode;
  status: string;
  workedSeconds: number;
  /** Planned minutes for today, used to fill the ring. */
  plannedMinutes: number | null;
  todayShift: Shift | null;
  unscheduled: boolean;
  today: TodaySummary;
}

/** The status pill, progress ring and planned / actual tiles from Main.dc.html. */
export function ClockCard(props: ClockCardProps) {
  const { mode, status, workedSeconds, plannedMinutes, todayShift, unscheduled, today } = props;
  const { colors } = useTheme();
  const look = modeColors[mode];
  const progress = plannedMinutes ? workedSeconds / 60 / plannedMinutes : 0;

  return (
    <View style={[styles.card, { backgroundColor: colors.surface }]}>
      <View style={styles.pills}>
        <View style={[styles.pill, { backgroundColor: colors[look.pillBg] }]}>
          <View style={[styles.dot, { backgroundColor: colors[look.pillFg] }]} />
          <Text variant="label" style={{ color: colors[look.pillFg] }}>
            {status}
          </Text>
        </View>
        {unscheduled && <Badge label="Unscheduled" tone="unscheduled" />}
      </View>

      <ProgressRing progress={progress} color={colors[look.ring]}>
        <Text variant="timer" accessibilityLabel={`Worked today ${formatClock(workedSeconds)}`}>
          {formatClock(workedSeconds)}
        </Text>
        <Text variant="caption" tone="secondary">
          worked today
        </Text>
        {plannedMinutes !== null && (
          <Text variant="small" tone="muted">
            {Math.round(progress * 100)}% of planned shift
          </Text>
        )}
      </ProgressRing>

      <View style={styles.tiles}>
        <View style={[styles.tile, { backgroundColor: colors.surfaceMuted }]}>
          <Text variant="small" tone="secondary">
            Planned
          </Text>
          {todayShift ? (
            <>
              <Text variant="numMedium">{formatTimeRange(todayShift.plannedStart, todayShift.plannedEnd)}</Text>
              <Text variant="small" tone="muted" numberOfLines={1}>
                {[todayShift.location, formatHours(spanMinutes(todayShift.plannedStart, todayShift.plannedEnd))]
                  .filter(Boolean)
                  .join(' · ')}
              </Text>
            </>
          ) : (
            <>
              <Text variant="numMedium">No shift</Text>
              <Text variant="small" tone="muted">
                Nothing planned today
              </Text>
            </>
          )}
        </View>
        <View style={[styles.tile, { backgroundColor: colors.surfaceMuted }]}>
          <Text variant="small" tone="secondary">
            Actual
          </Text>
          <Text variant="numMedium">{today.actualRange}</Text>
          {!today.started ? (
            <Text variant="small" tone="muted">
              Not started
            </Text>
          ) : today.lateMinutes > 0 ? (
            <Text variant="small" tone="danger">
              Late {today.lateMinutes} min
            </Text>
          ) : (
            <Text variant="small" tone="success">
              On time
            </Text>
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.xxl,
    paddingHorizontal: 20,
    paddingTop: 22,
    paddingBottom: 20,
    alignItems: 'center',
    gap: 14,
  },
  pills: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.pill,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  tiles: {
    alignSelf: 'stretch',
    flexDirection: 'row',
    gap: 10,
  },
  tile: {
    flex: 1,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 4,
  },
});
