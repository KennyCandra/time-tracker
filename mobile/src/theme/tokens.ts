/** Design tokens from the approved canvas (design/*.dc.html), plus a matching dark palette. */

export interface Palette {
  ground: string;
  surface: string;
  surfaceMuted: string;
  border: string;
  borderStrong: string;
  ink: string;
  inkInverse: string;
  textSecondary: string;
  textMuted: string;

  /** Text on solid primary / break fills. */
  onAccent: string;
  onAccentMuted: string;
  primary: string;
  primarySoft: string;
  primaryOnSoft: string;

  breakTone: string;
  breakSoft: string;
  breakOnSoft: string;

  unscheduled: string;

  success: string;
  successSoft: string;
  danger: string;
  dangerSoft: string;

  ring: string;
  ringIdle: string;
}

const light: Palette = {
  ground: '#F5F6F8',
  surface: '#FFFFFF',
  surfaceMuted: '#F8FAFC',
  border: '#E2E8F0',
  borderStrong: '#CBD5E1',
  ink: '#0F172A',
  inkInverse: '#FFFFFF',
  textSecondary: '#475569',
  textMuted: '#64748B',

  onAccent: '#FFFFFF',
  onAccentMuted: '#DBEAFE',
  primary: '#1D4ED8',
  primarySoft: '#DBEAFE',
  primaryOnSoft: '#1E40AF',

  breakTone: '#C2410C',
  breakSoft: '#FFEDD5',
  breakOnSoft: '#9A3412',

  unscheduled: '#6D28D9',

  success: '#047857',
  successSoft: '#ECFDF5',
  danger: '#B91C1C',
  dangerSoft: '#FEF2F2',

  ring: '#E2E8F0',
  ringIdle: '#94A3B8',
};

const dark: Palette = {
  ground: '#0B1120',
  surface: '#141C2F',
  surfaceMuted: '#1B2438',
  border: '#26314A',
  borderStrong: '#3A4762',
  ink: '#E2E8F0',
  inkInverse: '#0B1120',
  textSecondary: '#A3B0C5',
  textMuted: '#7C8AA3',

  onAccent: '#FFFFFF',
  onAccentMuted: '#DBEAFE',
  primary: '#2563EB',
  primarySoft: '#1E2A4A',
  primaryOnSoft: '#93C5FD',

  breakTone: '#F97316',
  breakSoft: '#3A2216',
  breakOnSoft: '#FDBA74',

  unscheduled: '#A78BFA',

  success: '#34D399',
  successSoft: '#0F2E26',
  danger: '#F87171',
  dangerSoft: '#3A1A1E',

  ring: '#26314A',
  ringIdle: '#4B5A75',
};

export const palettes = { light, dark } as const;
export type ColorScheme = keyof typeof palettes;

export const fonts = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
  numMedium: 'SpaceGrotesk_500Medium',
  numSemibold: 'SpaceGrotesk_600SemiBold',
  numBold: 'SpaceGrotesk_700Bold',
} as const;

export const radius = { sm: 12, md: 14, lg: 16, xl: 20, xxl: 24, pill: 999 } as const;

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 28 } as const;
