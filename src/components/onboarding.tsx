import { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleProp, Text, View, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { fonts, goldDiagonal, goldHorizontal, radii, makeStyles, useTheme } from '../theme';
import { CheckMd, ChevronLeft } from '../assets/icons';
import { haptic, useKeyboardVisible } from '../ux/feedback';

export const TOTAL_STEPS = 7;

/** Onboarding shell: back button + "Step N of 7", segmented progress, scrolling body, sticky CTA footer. */
export function StepScreen({
  step,
  onBack,
  footer,
  children,
}: {
  step: number;
  onBack: () => void;
  footer: ReactNode;
  children: ReactNode;
}) {
  const { colors } = useTheme();
  const s = useStyles();
  const insets = useSafeAreaInsets();
  const typing = useKeyboardVisible();
  return (
    <SafeAreaView style={s.screen} edges={['top', 'left', 'right']}>
      <View style={s.top}>
        <View style={s.topRow}>
          <Pressable onPress={onBack} style={s.back} hitSlop={8} accessibilityRole="button" accessibilityLabel="Back">
            <ChevronLeft width={20} height={20} />
          </Pressable>
          <Text style={s.stepText}>
            Step {step} of {TOTAL_STEPS}
          </Text>
          <View style={{ width: 40 }} />
        </View>
        <View style={s.progress}>
          {Array.from({ length: TOTAL_STEPS }, (_, i) =>
            i < step ? (
              <LinearGradient key={i} {...goldHorizontal} style={s.seg} />
            ) : (
              <View key={i} style={[s.seg, { backgroundColor: colors.divider }]} />
            ),
          )}
        </View>
      </View>
      {/* Android resizes the window for the keyboard itself; padding on top of that pushed the footer over the fields. */}
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={s.body}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
        >
          {children}
        </ScrollView>
        <View style={[s.footer, { paddingBottom: typing ? 12 : Math.max(insets.bottom, 20) }]}>{footer}</View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export function StepTitle({ title, subtitle, gap = 20 }: { title: string; subtitle?: string; gap?: number }) {
  const s = useStyles();
  return (
    <View style={{ paddingBottom: gap }}>
      <Text style={s.h1}>{title}</Text>
      {subtitle ? <Text style={s.sub}>{subtitle}</Text> : null}
    </View>
  );
}

/** 24px rounded-square checkbox; gold gradient fill with check when on. */
export function GoldCheck({ checked }: { checked: boolean }) {
  const { colors } = useTheme();
  const s = useStyles();
  return checked ? (
    <LinearGradient {...goldDiagonal} style={[s.check, { borderColor: colors.goldFill }]}>
      <CheckMd width={16} height={16} />
    </LinearGradient>
  ) : (
    <View style={s.check} />
  );
}

/** 24px radio circle with 12px gold dot when selected. */
export function Radio({ selected }: { selected: boolean }) {
  const { colors } = useTheme();
  const s = useStyles();
  return (
    <View style={[s.radio, selected && { borderColor: colors.gold }]}>
      {selected ? <View style={s.radioDot} /> : null}
    </View>
  );
}

/** Selectable card: gold border + tinted bg when selected. */
export function SelectCard({
  selected,
  onPress,
  style,
  children,
}: {
  selected: boolean;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}) {
  const { colors } = useTheme();
  const s = useStyles();
  return (
    <Pressable
      onPress={() => {
        haptic.select();
        onPress();
      }}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      style={({ pressed }) => [s.card, selected && { backgroundColor: colors.goldTint, borderColor: colors.gold }, pressed && { opacity: 0.8 }, style]}
    >
      {children}
    </Pressable>
  );
}

/** Gold-tinted square holding a sport/goal icon. */
export function IconTile({ size, radius, children }: { size: number; radius: number; children: ReactNode }) {
  const s = useStyles();
  return <View style={[s.tile, { width: size, height: size, borderRadius: radius }]}>{children}</View>;
}

export function Chip({
  label,
  selected,
  onPress,
  size = 'md',
  dashed,
  dim,
}: {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  size?: 'md' | 'sm';
  dashed?: boolean;
  dim?: number;
}) {
  const { colors } = useTheme();
  const s = useStyles();
  const box = size === 'md' ? s.chipMd : s.chipSm;
  const press = onPress
    ? () => {
        haptic.select();
        onPress();
      }
    : undefined;
  const text = [s.chipText, size === 'sm' && { fontSize: 12 }];
  if (selected) {
    return (
      <Pressable onPress={press} accessibilityRole="button" accessibilityState={{ selected: true }}>
        <LinearGradient {...goldDiagonal} style={[box, { borderColor: colors.goldFill }]}>
          <Text style={[text, { fontFamily: fonts.extrabold, color: colors.onGold }]}>{label}</Text>
        </LinearGradient>
      </Pressable>
    );
  }
  return (
    <Pressable
      onPress={press}
      disabled={!onPress}
      accessibilityRole="button"
      style={({ pressed }) => [box, s.chipIdle, dashed && { borderStyle: 'dashed' }, dim != null && { opacity: dim }, pressed && { opacity: 0.7 }]}
    >
      <Text style={text}>{label}</Text>
    </Pressable>
  );
}

export function Badge({ label, tone = 'muted' }: { label: string; tone?: 'muted' | 'gold' }) {
  const { colors } = useTheme();
  const s = useStyles();
  const gold = tone === 'gold';
  return (
    <View style={[s.badge, gold && { backgroundColor: colors.goldTint, borderWidth: 1, borderColor: 'rgba(212,160,23,0.3)' }]}>
      <Text style={[s.badgeText, gold && { color: colors.gold }]}>{label}</Text>
    </View>
  );
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
  compact,
  style,
  height,
  fontSize,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  compact?: boolean;
  style?: StyleProp<ViewStyle>;
  /** Overrides for denser controls (workout screen uses 32px / 13px). */
  height?: number;
  fontSize?: number;
}) {
  const { colors } = useTheme();
  const s = useStyles();
  const h = height ?? (compact ? 34 : 40);
  const fs = fontSize ? { fontSize } : null;
  return (
    <View style={[s.segWrap, { padding: compact || height ? 3 : 4 }, style]}>
      {options.map((o) =>
        o.value === value ? (
          <LinearGradient key={o.value} {...goldDiagonal} style={[s.segOpt, { height: h }]}>
            <Text style={[s.segText, fs, { fontFamily: fonts.extrabold, color: colors.onGold }]}>{o.label}</Text>
          </LinearGradient>
        ) : (
          <Pressable
            key={o.value}
            onPress={() => {
              haptic.select();
              onChange(o.value);
            }}
            accessibilityRole="button"
            style={({ pressed }) => [s.segOpt, { height: h }, pressed && { opacity: 0.7 }]}
          >
            <Text style={[s.segText, fs]}>{o.label}</Text>
          </Pressable>
        ),
      )}
    </View>
  );
}

export function SectionLabel({ children, style }: { children: string; style?: StyleProp<ViewStyle> }) {
  const s = useStyles();
  return (
    <View style={style}>
      <Text style={s.label}>{children}</Text>
    </View>
  );
}

export const useOnboardingStyles = makeStyles((colors) => ({
  eyebrow: { fontFamily: fonts.extrabold, fontSize: 11, letterSpacing: 1.8, textTransform: 'uppercase', color: colors.gold },
}));

const useStyles = makeStyles((colors) => ({
  screen: { flex: 1, backgroundColor: colors.bg },
  top: { paddingTop: 6, paddingHorizontal: 24 },
  topRow: { height: 40, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  back: {
    width: 40,
    height: 40,
    borderRadius: radii.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.divider,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepText: { fontFamily: fonts.bold, fontSize: 12, letterSpacing: 1.6, textTransform: 'uppercase', color: colors.textMuted },
  progress: { flexDirection: 'row', gap: 6, paddingTop: 8 },
  seg: { flex: 1, height: 4, borderRadius: 2 },
  body: { paddingTop: 22, paddingHorizontal: 24, paddingBottom: 24 },
  footer: {
    backgroundColor: colors.bg,
    borderTopWidth: 1,
    borderTopColor: colors.divider,
    paddingTop: 14,
    paddingHorizontal: 24,
  },

  h1: { fontFamily: fonts.extrabold, fontSize: 30, lineHeight: 36, letterSpacing: -0.6, color: colors.text },
  sub: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 22, color: colors.textMuted, paddingTop: 8 },

  check: {
    width: 24,
    height: 24,
    borderRadius: 7,
    borderWidth: 2,
    borderColor: colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radio: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioDot: { width: 12, height: 12, borderRadius: 6, backgroundColor: colors.goldFill },

  card: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.divider, borderRadius: radii.card },
  tile: {
    backgroundColor: colors.goldTint,
    borderWidth: 1,
    borderColor: 'rgba(212,160,23,0.25)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  chipMd: { height: 38, paddingHorizontal: 16, borderRadius: 19, borderWidth: 1, justifyContent: 'center' },
  chipSm: { height: 30, paddingHorizontal: 12, borderRadius: 19, borderWidth: 1, justifyContent: 'center' },
  chipIdle: { backgroundColor: colors.surface, borderColor: colors.border },
  chipText: { fontFamily: fonts.semibold, fontSize: 14, color: colors.textSoft },

  badge: { height: 24, paddingHorizontal: 10, borderRadius: 12, backgroundColor: colors.chip, justifyContent: 'center' },
  badgeText: { fontFamily: fonts.bold, fontSize: 11, letterSpacing: 0.3, color: colors.textMuted },

  segWrap: {
    flexDirection: 'row',
    gap: 4,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.divider,
    borderRadius: radii.input,
  },
  segOpt: { flex: 1, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  segText: { fontFamily: fonts.semibold, fontSize: 14, color: colors.textMuted },

  label: { fontFamily: fonts.semibold, fontSize: 12, letterSpacing: 0.8, textTransform: 'uppercase', color: colors.textMuted },
}));
