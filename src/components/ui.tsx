import { ReactNode, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleProp,
    Text,
  TextInput,
  TextInputProps,
  TextStyle,
  View,
  ViewStyle,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';

import { fonts, goldGradient, radii, makeStyles, useTheme } from '../theme';
import { ChevronLeft, type IconComponent, Close, Eye, CheckSm, AlertTriangle } from '../assets/icons';
import { haptic } from '../ux/feedback';

type Icon = IconComponent;

export function Screen({ children, scroll = true, header }: { children: ReactNode; scroll?: boolean; header?: ReactNode }) {
  const styles = useUiStyles();
  return (
    <SafeAreaView style={styles.screen} edges={['top', 'left', 'right']}>
      {header}
      {scroll ? (
        <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
          <ScrollView
            contentContainerStyle={styles.body}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
            showsVerticalScrollIndicator={false}
          >
            {children}
          </ScrollView>
        </KeyboardAvoidingView>
      ) : (
        <View style={[styles.body, { flex: 1 }]}>{children}</View>
      )}
    </SafeAreaView>
  );
}

export function NavHeader({ title, onBack, variant = 'back' }: { title: string; onBack: () => void; variant?: 'back' | 'close' }) {
  const styles = useUiStyles();
  const Glyph = variant === 'close' ? Close : ChevronLeft;
  return (
    <View style={styles.header}>
      <Pressable onPress={onBack} style={styles.headerBtn} hitSlop={8} accessibilityRole="button" accessibilityLabel="Back">
        <Glyph width={20} height={20} />
      </Pressable>
      <Text style={styles.headerTitle}>{title}</Text>
      <View style={{ width: 40 }} />
    </View>
  );
}

export function Spacer({ h }: { h: number }) {
  return <View style={{ height: h }} />;
}

export function PrimaryButton({
  label,
  onPress,
  style,
  disabled,
  trailingIcon: Trailing,
  leadingIcon: Leading,
  loading,
}: {
  label: string;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  disabled?: boolean;
  trailingIcon?: Icon;
  leadingIcon?: Icon;
  /** Busy: keeps the gold look with a spinner, and ignores taps. */
  loading?: boolean;
}) {
  const { colors } = useTheme();
  const styles = useUiStyles();
  if (disabled && !loading) {
    return (
      <View style={[styles.primary, { backgroundColor: colors.chip }, style]} accessibilityRole="button" accessibilityState={{ disabled: true }}>
        <Text style={[styles.primaryLabel, { color: colors.textDisabled }]}>{label}</Text>
      </View>
    );
  }
  return (
    <Pressable
      onPress={
        loading
          ? undefined
          : () => {
              haptic.tap();
              onPress?.();
            }
      }
      accessibilityRole="button"
      accessibilityState={{ busy: !!loading }}
      style={({ pressed }) => [styles.primaryShadow, pressed && { opacity: 0.85, transform: [{ scale: 0.985 }] }, loading && { opacity: 0.9 }, style]}
    >
      <LinearGradient {...goldGradient} style={[styles.primary, { flexDirection: 'row', gap: 10 }]}>
        {loading ? <ActivityIndicator size="small" color={colors.onGold} /> : null}
        {Leading && !loading ? <Leading width={18} height={18} /> : null}
        <Text style={styles.primaryLabel}>{label}</Text>
        {Trailing && !loading ? <Trailing width={18} height={18} /> : null}
      </LinearGradient>
    </Pressable>
  );
}

export function OutlineButton({
  label,
  onPress,
  icon: IconCmp,
  iconSize = 20,
  height = 56,
  tone = 'default',
  textStyle,
}: {
  label: string;
  onPress?: () => void;
  icon?: Icon;
  iconSize?: number;
  height?: number;
  tone?: 'default' | 'gold' | 'muted';
  textStyle?: StyleProp<TextStyle>;
}) {
  const { colors } = useTheme();
  const styles = useUiStyles();
  const small = height < 56;
  return (
    <Pressable
      onPress={
        onPress
          ? () => {
              haptic.tap();
              onPress();
            }
          : undefined
      }
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.outline,
        { height, borderRadius: small ? radii.md : radii.lg },
        tone === 'gold' && { borderColor: colors.gold },
        pressed && { opacity: 0.7 },
      ]}
    >
      {IconCmp ? <IconCmp width={iconSize} height={iconSize} /> : null}
      <Text
        style={[
          styles.outlineLabel,
          small && { fontSize: 14 },
          tone === 'gold' && { color: colors.gold },
          tone === 'muted' && { color: colors.textMuted },
          textStyle,
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

type FieldProps = Omit<TextInputProps, 'style'> & {
  label: string;
  icon: Icon;
  error?: string;
  /** Show the eye toggle at the end of the field. */
  revealable?: boolean;
  /** Controlled visibility, used when the screen has its own "Show password" control. */
  revealed?: boolean;
  onToggleReveal?: () => void;
  gap?: number;
  trailing?: ReactNode;
};

export function TextField({ label, icon: IconCmp, error, revealable, revealed, onToggleReveal, secureTextEntry, gap = 18, trailing, ...input }: FieldProps) {
  const { colors } = useTheme();
  const styles = useUiStyles();
  const [localReveal, setLocalReveal] = useState(false);
  const isRevealed = revealed ?? localReveal;
  const toggle = onToggleReveal ?? (() => setLocalReveal((v) => !v));
  return (
    <View style={{ paddingBottom: gap, width: '100%' }}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <View style={[styles.field, error ? { borderColor: colors.danger } : null]}>
        <IconCmp width={18} height={18} />
        <TextInput
          {...input}
          secureTextEntry={secureTextEntry && !isRevealed}
          placeholderTextColor={colors.textDim}
          selectionColor={colors.gold}
          style={styles.fieldInput}
        />
        {revealable ? (
          <Pressable onPress={toggle} hitSlop={10} accessibilityLabel={isRevealed ? 'Hide password' : 'Show password'}>
            <Eye width={18} height={18} />
          </Pressable>
        ) : null}
        {trailing}
      </View>
      {error ? (
        <View style={styles.errorRow}>
          <AlertTriangle width={14} height={14} />
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : null}
    </View>
  );
}

/** An error from the server or a form check, shown above a screen's main button. */
export function FormError({ message, style }: { message?: string | null; style?: StyleProp<ViewStyle> }) {
  const styles = useUiStyles();
  if (!message) return null;
  return (
    <View style={[styles.errorRow, { paddingTop: 0, paddingBottom: 14 }, style]} accessibilityRole="alert">
      <AlertTriangle width={14} height={14} />
      <Text style={styles.errorText}>{message}</Text>
    </View>
  );
}

export function Checkbox({ checked, onPress, label }: { checked: boolean; onPress: () => void; label: string }) {
  const { colors } = useTheme();
  const styles = useUiStyles();
  return (
    <Pressable
      onPress={() => {
        haptic.select();
        onPress();
      }}
      style={styles.checkRow}
      hitSlop={6}
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
    >
      <View style={[styles.checkbox, checked && { backgroundColor: colors.goldFill, borderColor: colors.goldFill }]}>
        {checked ? <CheckSm width={14} height={14} /> : null}
      </View>
      <Text style={styles.checkLabel}>{label}</Text>
    </Pressable>
  );
}

export function RuleRow({ met, label }: { met: boolean; label: string }) {
  const { colors } = useTheme();
  const styles = useUiStyles();
  return (
    <View style={styles.rule}>
      <View style={[styles.ruleDot, met && { backgroundColor: colors.success, borderColor: colors.success }]}>
        {met ? <CheckSm width={14} height={14} /> : null}
      </View>
      <Text style={[styles.ruleText, met && { color: colors.success }]}>{label}</Text>
    </View>
  );
}

export function OrDivider() {
  const styles = useUiStyles();
  return (
    <View style={styles.orRow}>
      <View style={styles.orLine} />
      <Text style={styles.orText}>or</Text>
      <View style={styles.orLine} />
    </View>
  );
}

export function StateLabel({ children }: { children: string }) {
  const styles = useUiStyles();
  return (
    <View style={styles.stateLabel}>
      <View style={styles.stateDot} />
      <Text style={styles.stateText}>{children}</Text>
    </View>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const styles = useUiStyles();
  return <View style={[styles.card, style]}>{children}</View>;
}

export const useUiStyles = makeStyles((colors) => ({
  screen: { flex: 1, backgroundColor: colors.bg },
  body: { paddingHorizontal: 24, paddingBottom: 32 },

  header: {
    height: 60,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  headerBtn: {
    width: 40,
    height: 40,
    borderRadius: radii.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.divider,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: { fontFamily: fonts.bold, fontSize: 17, color: colors.text },

  // drop-shadow(0 8px 12px rgba(212,160,23,0.22))
  primaryShadow: {
    borderRadius: radii.lg,
    shadowColor: colors.goldFill,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.22,
    shadowRadius: 12,
    elevation: 8,
  },
  primary: { height: 56, borderRadius: radii.lg, alignItems: 'center', justifyContent: 'center' },
  primaryLabel: { fontFamily: fonts.extrabold, fontSize: 16, letterSpacing: 0.2, color: colors.onGold },

  outline: {
    width: '100%',
    borderWidth: 1,
    borderColor: colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  outlineLabel: { fontFamily: fonts.extrabold, fontSize: 16, letterSpacing: 0.2, color: colors.text },

  fieldLabel: {
    fontFamily: fonts.semibold,
    fontSize: 12,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    color: colors.textMuted,
    marginBottom: 8,
  },
  field: {
    height: 52,
    borderRadius: radii.input,
    backgroundColor: colors.input,
    borderWidth: 1,
    borderColor: colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
  },
  fieldInput: { flex: 1, height: '100%', fontFamily: fonts.regular, fontSize: 16, color: colors.text, padding: 0 },
  errorRow: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingTop: 8 },
  errorText: { fontFamily: fonts.regular, fontSize: 13, color: colors.dangerText, flexShrink: 1 },

  checkRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: radii.sm,
    borderWidth: 2,
    borderColor: colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkLabel: { fontFamily: fonts.regular, fontSize: 14, color: colors.textMuted },

  rule: { flexDirection: 'row', alignItems: 'center', gap: 10, height: 26, paddingBottom: 8 },
  ruleDot: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ruleText: { fontFamily: fonts.regular, fontSize: 13, color: colors.textDim },

  orRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  orLine: { flex: 1, height: 1, backgroundColor: colors.divider },
  orText: { fontFamily: fonts.regular, fontSize: 13, color: colors.textDim },

  stateLabel: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 23, paddingBottom: 10 },
  stateDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.info },
  stateText: { fontFamily: fonts.extrabold, fontSize: 10, letterSpacing: 1.6, textTransform: 'uppercase', color: colors.info },

  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.divider,
    borderRadius: radii.card,
  },

  h1: { fontFamily: fonts.extrabold, fontSize: 30, lineHeight: 36, letterSpacing: -0.6, color: colors.text },
  lead: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 22, color: colors.textMuted },
  link: { fontFamily: fonts.bold, color: colors.gold },
}));
