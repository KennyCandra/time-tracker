import { StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme/ThemeProvider';

import { Button } from './Button';
import { Icon, type IconName } from './Icon';
import { Text } from './Text';

interface EmptyStateProps {
  icon: IconName;
  title: string;
  message?: string;
  action?: { label: string; onPress: () => void };
}

export function EmptyState({ icon, title, message, action }: EmptyStateProps) {
  const { colors } = useTheme();
  return (
    <View style={styles.container}>
      <Icon name={icon} color={colors.textMuted} size={32} />
      <Text variant="subtitle" style={styles.center}>
        {title}
      </Text>
      {message && (
        <Text variant="caption" tone="secondary" style={styles.center}>
          {message}
        </Text>
      )}
      {action && <Button label={action.label} onPress={action.onPress} variant="outline" style={styles.action} />}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    gap: 8,
    paddingVertical: 40,
    paddingHorizontal: 24,
  },
  center: {
    textAlign: 'center',
  },
  action: {
    marginTop: 8,
    height: 44,
  },
});
