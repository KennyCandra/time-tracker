import { StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme/ThemeProvider';
import { radius, type Palette } from '@/theme/tokens';

import { Icon, type IconName } from './Icon';
import { Text } from './Text';

export type NoticeTone = 'danger' | 'warning' | 'success' | 'neutral';

const looks: Record<NoticeTone, { bg: keyof Palette; fg: keyof Palette; icon: IconName }> = {
  danger: { bg: 'dangerSoft', fg: 'danger', icon: 'alert' },
  warning: { bg: 'breakSoft', fg: 'breakTone', icon: 'clock' },
  success: { bg: 'successSoft', fg: 'success', icon: 'check' },
  neutral: { bg: 'surface', fg: 'textSecondary', icon: 'clock' },
};

interface NoticeProps {
  tone: NoticeTone;
  title?: string;
  message: string;
}

/** Inline banner for errors and break-rule feedback. */
export function Notice({ tone, title, message }: NoticeProps) {
  const { colors } = useTheme();
  const look = looks[tone];
  const fg = colors[look.fg];

  return (
    <View
      accessibilityRole={tone === 'danger' ? 'alert' : undefined}
      style={[styles.notice, { backgroundColor: colors[look.bg] }]}
    >
      <Icon name={look.icon} color={fg} size={20} />
      <View style={styles.body}>
        {title && (
          <Text variant="label" style={{ color: fg }}>
            {title}
          </Text>
        )}
        <Text variant="caption" style={!title && { color: fg }}>
          {message}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  notice: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    borderRadius: radius.lg,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  body: {
    flex: 1,
    gap: 2,
  },
});
