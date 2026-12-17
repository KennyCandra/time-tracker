import { StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme/ThemeProvider';
import { fonts, radius, type Palette } from '@/theme/tokens';

import { Text } from './Text';

export type BadgeTone = 'neutral' | 'primary' | 'break' | 'danger' | 'success' | 'unscheduled';

const toneColors: Record<Exclude<BadgeTone, 'unscheduled'>, { bg: keyof Palette; fg: keyof Palette }> = {
  neutral: { bg: 'surfaceMuted', fg: 'textSecondary' },
  primary: { bg: 'primarySoft', fg: 'primaryOnSoft' },
  break: { bg: 'breakSoft', fg: 'breakOnSoft' },
  danger: { bg: 'dangerSoft', fg: 'danger' },
  success: { bg: 'successSoft', fg: 'success' },
};

interface BadgeProps {
  label: string;
  tone?: BadgeTone;
}

/** Status chip. Unscheduled entries use the dashed purple outline from the design. */
export function Badge({ label, tone = 'neutral' }: BadgeProps) {
  const { colors } = useTheme();
  const isUnscheduled = tone === 'unscheduled';
  const color = isUnscheduled ? colors.unscheduled : colors[toneColors[tone].fg];
  const container = isUnscheduled
    ? [styles.dashed, { borderColor: color }]
    : { backgroundColor: colors[toneColors[tone].bg] };

  return (
    <View style={[styles.badge, container]}>
      <Text style={[styles.label, { color }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    borderRadius: radius.pill,
    paddingHorizontal: 9,
    paddingVertical: 3,
  },
  dashed: {
    borderWidth: 1,
    borderStyle: 'dashed',
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  label: {
    fontFamily: fonts.semibold,
    fontSize: 12,
    lineHeight: 16,
  },
});
