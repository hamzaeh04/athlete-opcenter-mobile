import {
  Outfit_400Regular,
  Outfit_500Medium,
  Outfit_600SemiBold,
  Outfit_700Bold,
  Outfit_800ExtraBold,
  Outfit_900Black,
} from '@expo-google-fonts/outfit';

export const fontAssets = {
  Outfit_400Regular,
  Outfit_500Medium,
  Outfit_600SemiBold,
  Outfit_700Bold,
  Outfit_800ExtraBold,
  Outfit_900Black,
};

// Outfit is the only typeface in the Figma file. React Native can't synthesize
// weights from a single family, so each weight maps to its own loaded font.
export const fonts = {
  regular: 'Outfit_400Regular',
  medium: 'Outfit_500Medium',
  semibold: 'Outfit_600SemiBold',
  bold: 'Outfit_700Bold',
  extrabold: 'Outfit_800ExtraBold',
  black: 'Outfit_900Black',
} as const;

export const colors = {
  bg: '#0a0a0f',
  surface: '#141418',
  input: '#15151c',
  divider: '#1f1f28',
  border: '#2a2a35',
  borderStrong: '#3a3a45',

  text: '#f5f5f0',
  textMuted: '#9a9a9a',
  textDim: '#6e6e78',
  textSoft: '#c8c8c8',
  textCaption: '#8a8a94',
  textHint: '#7a7a84',
  textFaint: '#5e5e68',
  textDisabled: '#55555f',
  chip: '#1c1c24',
  tabBar: '#0f0f14',
  sheet: '#121217',
  tile: '#1a1a22',
  textWarm: '#b8b8b0',
  textCue: '#d8d8d2',
  practice: '#3b82f6',
  warning: '#f08c2e',

  gold: '#d4a017',
  goldLight: '#e2b23a',
  goldDark: '#b8860b',
  goldTint: '#1a1708',
  goldBorder: 'rgba(212,160,23,0.35)',

  success: '#4cc46b',
  successTint: 'rgba(52,168,83,0.15)',
  danger: '#e5484d',
  dangerText: '#ff6b6f',
  dangerTint: 'rgba(229,72,77,0.14)',
  dangerBorder: 'rgba(229,72,77,0.35)',
  info: '#7fa7ff',
} as const;

// Primary CTA gradient: linear-gradient(170.7deg, #e2b23a 0%, #d4a017 45%, #b8860b 100%)
export const goldGradient = {
  colors: [colors.goldLight, colors.gold, colors.goldDark] as const,
  locations: [0, 0.45, 1] as const,
  start: { x: 0.42, y: 0 },
  end: { x: 0.58, y: 1 },
};

// Selected chips, checkboxes and segments: linear-gradient(135deg, #d4a017, #b8860b)
export const goldDiagonal = {
  colors: [colors.gold, colors.goldDark] as const,
  start: { x: 0, y: 0 },
  end: { x: 1, y: 1 },
};

// Progress bars: left-to-right #d4a017 → #b8860b
export const goldHorizontal = {
  colors: [colors.gold, colors.goldDark] as const,
  start: { x: 0, y: 0 },
  end: { x: 1, y: 0 },
};

// Highlighted cards (today's workout, PR detected, age tier): #1f1a08 → #15130a → #121210
export const goldGlow = {
  colors: ['#1f1a08', '#15130a', '#121210'] as const,
  locations: [0.037, 0.593, 0.963] as const,
  start: { x: 0.3, y: 0 },
  end: { x: 0.7, y: 1 },
};

export const radii = { sm: 6, md: 12, input: 14, lg: 16, card: 18 } as const;
