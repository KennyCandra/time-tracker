import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useTheme } from '@/theme/ThemeProvider';
import { fonts, radius } from '@/theme/tokens';

import { Icon } from './Icon';
import { Text } from './Text';

interface AuthScreenProps {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer?: ReactNode;
}

/** Shared frame for the sign-in, register and forgot-password screens (MobileLogin.dc.html). */
export function AuthScreen({ title, subtitle, children, footer }: AuthScreenProps) {
  const { colors } = useTheme();

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.ground }]}>
      <KeyboardAvoidingView style={styles.safe} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.header}>
            <View style={[styles.logo, { backgroundColor: colors.primary }]}>
              <Icon name="stopwatch" color={colors.onAccent} size={30} />
            </View>
            <View style={styles.titles}>
              <Text accessibilityRole="header" style={styles.title}>
                {title}
              </Text>
              <Text tone="secondary">{subtitle}</Text>
            </View>
          </View>
          <View style={styles.form}>{children}</View>
          {footer && <View style={styles.footer}>{footer}</View>}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    gap: 32,
    paddingHorizontal: 24,
    paddingTop: 48,
    paddingBottom: 24,
  },
  header: {
    gap: 20,
  },
  logo: {
    width: 56,
    height: 56,
    borderRadius: radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titles: {
    gap: 8,
  },
  title: {
    fontFamily: fonts.numBold,
    fontSize: 32,
    lineHeight: 38,
    letterSpacing: -0.5,
  },
  form: {
    gap: 16,
  },
  footer: {
    marginTop: 'auto',
    alignItems: 'center',
  },
});
