import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Appearance, StyleSheet, useColorScheme } from 'react-native';
import Storage from 'expo-sqlite/kv-store';

import { dark, light, type Palette } from './palettes';

export type ThemePreference = 'dark' | 'light' | 'system';
type Scheme = 'dark' | 'light';

const KEY = 'theme';
const PALETTES: Record<Scheme, Palette> = { dark, light };

const glow = (c: Palette) => ({
  colors: [c.glowStart, c.glowMid, c.glowEnd] as const,
  locations: [0.037, 0.593, 0.963] as const,
  start: { x: 0.3, y: 0 },
  end: { x: 0.7, y: 1 },
});
const GLOWS = { dark: glow(dark), light: glow(light) };

type Theme = {
  scheme: Scheme;
  colors: Palette;
  /** Gradient of highlighted cards (today's workout, PR detected, age tier). */
  goldGlow: ReturnType<typeof glow>;
  preference: ThemePreference;
  setPreference: (preference: ThemePreference) => void;
};

/** Read synchronously, so the first frame is already in the right theme. Dark until the athlete chooses. */
function storedPreference(): ThemePreference {
  try {
    const saved = Storage.getItemSync(KEY);
    return saved === 'light' || saved === 'system' ? saved : 'dark';
  } catch {
    return 'dark';
  }
}

const ThemeContext = createContext<Theme>({
  scheme: 'dark',
  colors: dark,
  goldGlow: GLOWS.dark,
  preference: 'dark',
  setPreference: () => undefined,
});

/** The app's colours. The choice belongs to the phone, not the account: it stays after logging out. */
export function ThemeProvider({ children }: { children: ReactNode }) {
  const [preference, setState] = useState(storedPreference);
  const system = useColorScheme();
  const scheme: Scheme = preference === 'system' ? (system === 'light' ? 'light' : 'dark') : preference;

  // Native parts (alerts, pickers, the keyboard) follow the same choice.
  useEffect(() => {
    Appearance.setColorScheme(preference === 'system' ? 'auto' : preference);
  }, [preference]);

  const setPreference = useCallback((next: ThemePreference) => {
    setState(next);
    Storage.setItem(KEY, next).catch(() => undefined);
  }, []);

  const value = useMemo(
    () => ({ scheme, colors: PALETTES[scheme], goldGlow: GLOWS[scheme], preference, setPreference }),
    [scheme, preference, setPreference],
  );
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export const useTheme = () => useContext(ThemeContext);

type Styles = Parameters<typeof StyleSheet.create>[0];

/**
 * `StyleSheet.create` for styles that use theme colours: returns a hook giving
 * the sheet of the current theme. Each theme's sheet is built once.
 *
 *   const useStyles = makeStyles((colors) => ({ screen: { backgroundColor: colors.bg } }));
 */
export function makeStyles<S extends Styles>(create: (colors: Palette) => S & Styles): () => Readonly<S> {
  const sheets: Partial<Record<Scheme, Readonly<S>>> = {};
  return function useStyles() {
    const { scheme } = useTheme();
    return (sheets[scheme] ??= StyleSheet.create<S>(create(PALETTES[scheme])));
  };
}
