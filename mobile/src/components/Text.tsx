import { Text as RNText, type TextProps as RNTextProps, type TextStyle } from 'react-native';

import { useTheme } from '@/theme/ThemeProvider';
import { fonts, type Palette } from '@/theme/tokens';

const variants = {
  title: { fontFamily: fonts.numBold, fontSize: 28, lineHeight: 34 },
  heading: { fontFamily: fonts.numBold, fontSize: 24, lineHeight: 30 },
  subtitle: { fontFamily: fonts.semibold, fontSize: 15, lineHeight: 20 },
  body: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 22 },
  label: { fontFamily: fonts.semibold, fontSize: 14, lineHeight: 20 },
  caption: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 18 },
  small: { fontFamily: fonts.medium, fontSize: 12, lineHeight: 16 },
  overline: { fontFamily: fonts.semibold, fontSize: 13, letterSpacing: 0.4, textTransform: 'uppercase' },
  timer: { fontFamily: fonts.numSemibold, fontSize: 44, letterSpacing: -1, fontVariant: ['tabular-nums'] },
  numLarge: { fontFamily: fonts.numSemibold, fontSize: 32, fontVariant: ['tabular-nums'] },
  numMedium: { fontFamily: fonts.numSemibold, fontSize: 17, fontVariant: ['tabular-nums'] },
  numSmall: { fontFamily: fonts.numSemibold, fontSize: 14, fontVariant: ['tabular-nums'] },
} satisfies Record<string, TextStyle>;

const tones = {
  default: 'ink',
  secondary: 'textSecondary',
  muted: 'textMuted',
  primary: 'primary',
  break: 'breakTone',
  danger: 'danger',
  success: 'success',
  onAccent: 'onAccent',
} satisfies Record<string, keyof Palette>;

export type TextVariant = keyof typeof variants;
export type TextTone = keyof typeof tones;

interface TextProps extends RNTextProps {
  variant?: TextVariant;
  tone?: TextTone;
}

export function Text({ variant = 'body', tone = 'default', style, ...rest }: TextProps) {
  const { colors } = useTheme();
  return <RNText style={[variants[variant], { color: colors[tones[tone]] }, style]} {...rest} />;
}
