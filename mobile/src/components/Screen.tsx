import type { ReactNode } from 'react';
import { RefreshControl, ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useTheme } from '@/theme/ThemeProvider';
import { spacing } from '@/theme/tokens';

interface ScreenProps {
  children: ReactNode;
  onRefresh?: () => void;
  refreshing?: boolean;
  /** Set to false for screens that render their own list; children then fill the safe area unpadded. */
  scroll?: boolean;
}

export function Screen({ children, onRefresh, refreshing = false, scroll = true }: ScreenProps) {
  const { colors } = useTheme();

  return (
    <SafeAreaView edges={['top']} style={[styles.safe, { backgroundColor: colors.ground }]}>
      {scroll ? (
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          refreshControl={
            onRefresh && (
              <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.textMuted} />
            )
          }
        >
          {children}
        </ScrollView>
      ) : (
        children
      )}
    </SafeAreaView>
  );
}

/** Shared with screens that render their own list, so every screen has the same gutters. */
export const screenPadding = {
  paddingHorizontal: spacing.xl,
  paddingTop: spacing.xxl,
  paddingBottom: spacing.lg,
} as const;

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    gap: 16,
    ...screenPadding,
  },
});
