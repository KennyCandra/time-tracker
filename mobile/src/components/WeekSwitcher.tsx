import { Pressable, StyleSheet, View } from 'react-native';

import { formatDayRange, type DayRange } from '@/lib/format';
import { useTheme } from '@/theme/ThemeProvider';

import { Icon } from './Icon';
import { Text } from './Text';

interface WeekSwitcherProps {
  range: DayRange;
  offset: number;
  onChange: (offset: number) => void;
}

/** "‹ 13 – 19 Dec ›" with a shortcut back to the current week. */
export function WeekSwitcher({ range, offset, onChange }: WeekSwitcherProps) {
  const { colors } = useTheme();

  return (
    <View style={styles.row}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Previous week"
        hitSlop={8}
        onPress={() => onChange(offset - 1)}
        style={styles.arrow}
      >
        <Icon name="chevronLeft" color={colors.textSecondary} size={20} />
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityHint="Jumps back to this week"
        disabled={offset === 0}
        onPress={() => onChange(0)}
        style={styles.label}
      >
        <Text variant="subtitle">{formatDayRange(range)}</Text>
        <Text variant="small" tone={offset === 0 ? 'muted' : 'primary'}>
          {offset === 0 ? 'This week' : 'Back to this week'}
        </Text>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Next week"
        hitSlop={8}
        onPress={() => onChange(offset + 1)}
        style={styles.arrow}
      >
        <Icon name="chevronRight" color={colors.textSecondary} size={20} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  arrow: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    alignItems: 'center',
    gap: 2,
  },
});
