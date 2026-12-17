import { StyleSheet, View } from 'react-native';

import type { TimeEntry } from '@/api/types';
import { Badge, type BadgeTone } from '@/components/Badge';
import { Card } from '@/components/Card';
import { Text } from '@/components/Text';
import { formatDayShort, formatDuration, formatTimeRange } from '@/lib/format';
import { fonts } from '@/theme/tokens';

const statusBadge: Record<TimeEntry['status'], { label: string; tone: BadgeTone }> = {
  pending: { label: 'Pending', tone: 'neutral' },
  approved: { label: 'Approved', tone: 'success' },
  corrected: { label: 'Corrected', tone: 'primary' },
};

/** One time entry; every figure is the API's `metrics`. */
export function EntryCard({ entry }: { entry: TimeEntry }) {
  const { metrics } = entry;
  const open = entry.clockOut === null;
  const status = statusBadge[entry.status];

  return (
    <Card>
      <View style={styles.row}>
        <Text variant="subtitle">{formatDayShort(entry.clockIn)}</Text>
        {open ? (
          <Badge label="In progress" tone="primary" />
        ) : (
          <Text variant="numMedium">{formatDuration(metrics.workedMinutes)}</Text>
        )}
      </View>
      <Text variant="numSmall" tone="secondary" style={styles.times}>
        {formatTimeRange(entry.clockIn, entry.clockOut)}
        {metrics.breakMinutes > 0 && ` · break ${metrics.breakMinutes} min`}
      </Text>
      <View style={styles.chips}>
        <Badge label={status.label} tone={status.tone} />
        {metrics.overtimeMinutes > 0 && <Badge label={`+${formatDuration(metrics.overtimeMinutes)} overtime`} tone="break" />}
        {metrics.lateMinutes > 0 && <Badge label={`Late ${metrics.lateMinutes} min`} tone="danger" />}
        {entry.unscheduled && <Badge label="Unscheduled" tone="unscheduled" />}
      </View>
      {entry.correctionNote && (
        <Text variant="caption" tone="secondary">
          “{entry.correctionNote}”
        </Text>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  times: {
    fontFamily: fonts.numMedium,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
});
