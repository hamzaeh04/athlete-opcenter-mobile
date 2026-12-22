/** The dark theme: the colours of the Figma file. */
export const dark = {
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

  /** Gold used as a fill (buttons, switches, bars). The same in both themes; what sits on it is `onGold`. */
  goldFill: '#d4a017',
  onGold: '#0a0a0f',

  textBright: '#e8e8e2',
  skill: '#34a853',
  dangerSoft: '#c8a8a8',
  dangerBody: '#c8b0b0',
  dangerChip: '#ff8a8d',
  warningText: '#e8c9a8',
  warningBody: '#c8b8a8',
  warningNote: '#9a8670',

  track: 'rgba(255,255,255,0.08)',
  trackSolid: '#23232b',
  hairline: 'rgba(255,255,255,0.06)',
  overlayPanel: 'rgba(10,10,15,0.55)',
  /** `surface`, fully transparent: the start of a fade into a card. */
  surfaceClear: 'rgba(20,20,24,0)',

  // Highlighted cards (today's workout, PR detected, age tier): #1f1a08 → #15130a → #121210
  glowStart: '#1f1a08',
  glowMid: '#15130a',
  glowEnd: '#121210',
  completeGlow: '#1e1909',
  paywallGlow: '#2e250a',
  gameStart: '#3a0f12',
  gameMid: '#1a0a0c',
} as const;

export type Palette = Record<keyof typeof dark, string>;

/**
 * The light theme: warm off-white with the same gold. Gold text and lines are
 * a deeper shade, because the brand gold is too pale to read on white; gold
 * fills keep the brand colour. Text colours have a contrast of at least 4.5:1
 * on the backgrounds they're used on (disabled text excepted).
 */
export const light: Palette = {
  bg: '#f6f5f1',
  surface: '#ffffff',
  input: '#fbfaf7',
  divider: '#e6e4dc',
  border: '#d6d3c8',
  borderStrong: '#8f8c82',

  text: '#16161c',
  textMuted: '#5c5c66',
  textDim: '#66666f',
  textSoft: '#3c3c45',
  textCaption: '#60606a',
  textHint: '#66666f',
  textFaint: '#68686f',
  textDisabled: '#9a9aa2',
  chip: '#eceae3',
  tabBar: '#ffffff',
  sheet: '#ffffff',
  tile: '#f3f2ed',
  textWarm: '#4a4a48',
  textCue: '#2e2e2c',
  practice: '#2563eb',
  warning: '#a84c06',

  gold: '#7d5b06',
  goldLight: '#e2b23a',
  goldDark: '#b8860b',
  goldTint: '#fbf3da',
  goldBorder: 'rgba(184,134,11,0.45)',

  success: '#1c7337',
  successTint: 'rgba(28,115,55,0.12)',
  danger: '#d13438',
  dangerText: '#b4232a',
  dangerTint: 'rgba(209,52,56,0.1)',
  dangerBorder: 'rgba(209,52,56,0.35)',
  info: '#3056c5',

  goldFill: '#d4a017',
  onGold: '#0a0a0f',

  textBright: '#26262d',
  skill: '#2b8a46',
  dangerSoft: '#7a3c40',
  dangerBody: '#6d3a3c',
  dangerChip: '#b4232a',
  warningText: '#6b3a0a',
  warningBody: '#6a4a2c',
  warningNote: '#7a5a38',

  track: 'rgba(0,0,0,0.08)',
  trackSolid: '#e6e4dc',
  hairline: 'rgba(0,0,0,0.08)',
  overlayPanel: 'rgba(255,255,255,0.7)',
  surfaceClear: 'rgba(255,255,255,0)',

  glowStart: '#fbf0cf',
  glowMid: '#fdf8e8',
  glowEnd: '#ffffff',
  completeGlow: '#f8e9bd',
  paywallGlow: '#f6e2a6',
  gameStart: '#fbdcdd',
  gameMid: '#fdf0f0',
};
