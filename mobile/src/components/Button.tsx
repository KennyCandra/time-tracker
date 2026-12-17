import { ActivityIndicator, Pressable, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';

import { useTheme } from '@/theme/ThemeProvider';
import { fonts, radius, type Palette } from '@/theme/tokens';

import { Text } from './Text';

export type ButtonVariant = 'primary' | 'ink' | 'break' | 'breakOutline' | 'outline';

const looks: Record<ButtonVariant, { bg: keyof Palette; fg: keyof Palette; border?: keyof Palette }> = {
  primary: { bg: 'primary', fg: 'onAccent' },
  ink: { bg: 'ink', fg: 'inkInverse' },
  break: { bg: 'breakTone', fg: 'onAccent' },
  breakOutline: { bg: 'surface', fg: 'breakTone', border: 'breakTone' },
  outline: { bg: 'surface', fg: 'ink', border: 'borderStrong' },
};

interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function Button({ label, onPress, variant = 'primary', loading = false, disabled = false, style }: ButtonProps) {
  const { colors } = useTheme();
  const look = looks[variant];
  const foreground = colors[look.fg];
  const inactive = disabled || loading;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: inactive, busy: loading }}
      disabled={inactive}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: colors[look.bg] },
        look.border && { borderColor: colors[look.border], borderWidth: 1.5 },
        (pressed || inactive) && styles.dimmed,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={foreground} />
      ) : (
        <Text style={[styles.label, { color: foreground }]}>{label}</Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    height: 56,
    borderRadius: radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  dimmed: {
    opacity: 0.7,
  },
  label: {
    fontFamily: fonts.semibold,
    fontSize: 17,
  },
});
