import {
  Outfit_400Regular,
  Outfit_500Medium,
  Outfit_600SemiBold,
  Outfit_700Bold,
  Outfit_800ExtraBold,
  Outfit_900Black,
} from '@expo-google-fonts/outfit';

import { dark } from './palettes';

export type { Palette } from './palettes';
export { makeStyles, ThemeProvider, useTheme, type ThemePreference } from './ThemeProvider';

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

// The gold gradients are fills: the same in both themes.
// Primary CTA gradient: linear-gradient(170.7deg, #e2b23a 0%, #d4a017 45%, #b8860b 100%)
export const goldGradient = {
  colors: [dark.goldLight, dark.goldFill, dark.goldDark] as const,
  locations: [0, 0.45, 1] as const,
  start: { x: 0.42, y: 0 },
  end: { x: 0.58, y: 1 },
};

// Selected chips, checkboxes and segments: linear-gradient(135deg, #d4a017, #b8860b)
export const goldDiagonal = {
  colors: [dark.goldFill, dark.goldDark] as const,
  start: { x: 0, y: 0 },
  end: { x: 1, y: 1 },
};

// Progress bars: left-to-right #d4a017 → #b8860b
export const goldHorizontal = {
  colors: [dark.goldFill, dark.goldDark] as const,
  start: { x: 0, y: 0 },
  end: { x: 1, y: 0 },
};

export const radii = { sm: 6, md: 12, input: 14, lg: 16, card: 18 } as const;
