import { ReactElement, ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, RefreshControlProps, ScrollView, StyleProp, Text, View, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';

import { fonts, goldGradient, radii, makeStyles, useTheme } from '../theme';
import type { IconComponent } from '../assets/icons';
import {
  ChevronLeft,
  Close,
  TabCalendarOff,
  TabHomeOn,
  TabNutritionOff,
  TabProgressOff,
  TabWorkoutOff,
} from '../assets/icons';
import { haptic, useKeyboardVisible } from '../ux/feedback';

/** Screen with the 60px title bar, scrolling body and optional sticky footer. */
export function AppScreen({
  title,
  onBack,
  backIcon = 'back',
  right,
  footer,
  children,
  bodyStyle,
  scroll = true,
  refreshControl,
  hideFooterWhileTyping = false,
}: {
  title: string;
  onBack: () => void;
  backIcon?: 'back' | 'close';
  right?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
  bodyStyle?: StyleProp<ViewStyle>;
  scroll?: boolean;
  refreshControl?: ReactElement<RefreshControlProps>;
  /** The sticky footer steps aside while the keyboard is up, so the field being typed in stays visible. */
  hideFooterWhileTyping?: boolean;
}) {
  const s = useStyles();
  const typing = useKeyboardVisible();
  return (
    <SafeAreaView style={s.screen} edges={['top', 'left', 'right']}>
      <HeaderBar title={title} onBack={onBack} backIcon={backIcon} right={right} />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
        {scroll ? (
          <ScrollView
            contentContainerStyle={[s.body, bodyStyle]}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
            refreshControl={refreshControl}
          >
            {children}
          </ScrollView>
        ) : (
          <View style={[s.body, { flex: 1 }, bodyStyle]}>{children}</View>
        )}
        {footer && !(typing && hideFooterWhileTyping) ? <Footer>{footer}</Footer> : null}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export function HeaderBar({
  title,
  onBack,
  backIcon = 'back',
  right,
}: {
  title: string;
  onBack: () => void;
  backIcon?: 'back' | 'close';
  right?: ReactNode;
}) {
  const s = useStyles();
  const Glyph = backIcon === 'close' ? Close : ChevronLeft;
  return (
    <View style={s.header}>
      <Pressable onPress={onBack} style={s.headerBtn} hitSlop={8} accessibilityRole="button" accessibilityLabel="Back">
        <Glyph width={20} height={20} />
      </Pressable>
      <Text style={s.headerTitle} numberOfLines={1}>
        {title}
      </Text>
      <View style={s.headerRight}>{right}</View>
    </View>
  );
}

export function Footer({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const s = useStyles();
  const insets = useSafeAreaInsets();
  return <View style={[s.footer, { paddingBottom: Math.max(insets.bottom, 20) }, style]}>{children}</View>;
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const s = useStyles();
  return <View style={[s.card, style]}>{children}</View>;
}

/** Gold-tinted gradient card used for highlighted content. */
export function GlowCard({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const { goldGlow } = useTheme();
  const s = useStyles();
  return (
    <LinearGradient {...goldGlow} style={[s.glow, style]}>
      {children}
    </LinearGradient>
  );
}

/** Small gradient CTA (44px "START", 36px "Test now"). */
export function GoldButton({
  label,
  onPress,
  height = 44,
  radius = radii.md,
  fontSize = 14,
  icon: Icon,
  iconSize = 14,
  style,
  testID,
}: {
  label: string;
  onPress?: () => void;
  height?: number;
  radius?: number;
  fontSize?: number;
  icon?: IconComponent;
  iconSize?: number;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}) {
  const s = useStyles();
  return (
    <Pressable
      testID={testID}
      onPress={
        onPress
          ? () => {
              haptic.tap();
              onPress();
            }
          : undefined
      }
      accessibilityRole="button"
      style={({ pressed }) => [s.goldShadow, { borderRadius: radius }, pressed && { opacity: 0.85, transform: [{ scale: 0.97 }] }, style]}
    >
      <LinearGradient {...goldGradient} style={[s.goldBtn, { height, borderRadius: radius, paddingHorizontal: 14 }]}>
        {Icon ? <Icon width={iconSize} height={iconSize} /> : null}
        <Text style={[s.goldLabel, { fontSize }]}>{label}</Text>
      </LinearGradient>
    </Pressable>
  );
}

/** 38–40px square icon button; gold variant for play, neutral for swap/close. */
export function IconSquare({
  icon: Icon,
  onPress,
  tone = 'neutral',
  size = 38,
  iconSize = 18,
  label,
}: {
  icon: IconComponent;
  onPress?: () => void;
  tone?: 'gold' | 'neutral' | 'surface';
  size?: number;
  iconSize?: number;
  label?: string;
}) {
  const { colors } = useTheme();
  const s = useStyles();
  return (
    <Pressable
      onPress={onPress}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [
        s.square,
        { width: size, height: size },
        tone === 'gold' && { backgroundColor: colors.goldTint, borderColor: colors.goldBorder },
        tone === 'surface' && { backgroundColor: colors.surface, borderColor: colors.divider },
        pressed && { opacity: 0.6 },
      ]}
    >
      <Icon width={iconSize} height={iconSize} />
    </Pressable>
  );
}

export function LinkText({ children, onPress, size = 14 }: { children: string; onPress?: () => void; size?: number }) {
  const { colors } = useTheme();
  return (
    <Pressable onPress={onPress} hitSlop={10} accessibilityRole="link" style={({ pressed }) => pressed && { opacity: 0.6 }}>
      <Text style={{ fontFamily: fonts.bold, fontSize: size, color: colors.gold }}>{children}</Text>
    </Pressable>
  );
}

const TABS: Record<string, { label: string; icon: IconComponent }> = {
  Home: { label: 'Home', icon: TabHomeOn },
  WorkoutTab: { label: 'Workout', icon: TabWorkoutOff },
  CalendarTab: { label: 'Calendar', icon: TabCalendarOff },
  ProgressTab: { label: 'Progress', icon: TabProgressOff },
  NutritionTab: { label: 'Nutrition', icon: TabNutritionOff },
};

/** Bottom tab bar matching the Figma: gold label + dot on the active tab. */
export function TabBar({ state, navigation }: BottomTabBarProps) {
  const { colors } = useTheme();
  const s = useStyles();
  const insets = useSafeAreaInsets();
  return (
    <View style={[s.tabBar, { paddingBottom: Math.max(insets.bottom, 10) }]}>
      {state.routes.map((route, index) => {
        const tab = TABS[route.name];
        const focused = state.index === index;
        const Icon = tab.icon;
        return (
          <Pressable
            key={route.key}
            style={s.tab}
            accessibilityRole="tab"
            accessibilityState={{ selected: focused }}
            onPress={() => {
              if (!focused) haptic.select();
              const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
              if (!focused && !event.defaultPrevented) navigation.navigate(route.name);
            }}
          >
            <Icon width={24} height={24} tintColor={focused ? colors.gold : colors.textFaint} />
            <Text style={[s.tabLabel, focused && s.tabLabelOn]}>{tab.label}</Text>
            {focused ? <View style={s.tabDot} /> : null}
          </Pressable>
        );
      })}
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  screen: { flex: 1, backgroundColor: colors.bg },
  body: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 24 },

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
  headerTitle: { flex: 1, textAlign: 'center', fontFamily: fonts.bold, fontSize: 17, color: colors.text, marginHorizontal: 8 },
  headerRight: { minWidth: 40, alignItems: 'flex-end' },

  footer: {
    backgroundColor: colors.bg,
    borderTopWidth: 1,
    borderTopColor: colors.divider,
    paddingTop: 14,
    paddingHorizontal: 24,
  },

  card: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.divider, borderRadius: radii.card },
  glow: { borderWidth: 1, borderColor: colors.goldBorder, borderRadius: radii.card },

  goldShadow: {
    shadowColor: colors.goldFill,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.22,
    shadowRadius: 12,
    elevation: 8,
  },
  goldBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  goldLabel: { fontFamily: fonts.extrabold, letterSpacing: 0.2, color: colors.onGold },

  square: {
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.chip,
    alignItems: 'center',
    justifyContent: 'center',
  },

  tabBar: {
    flexDirection: 'row',
    backgroundColor: colors.tabBar,
    borderTopWidth: 1,
    borderTopColor: colors.divider,
    paddingTop: 10,
    paddingHorizontal: 6,
  },
  tab: { flex: 1, alignItems: 'center', gap: 5 },
  tabLabel: { fontFamily: fonts.semibold, fontSize: 10.5, color: colors.textFaint },
  tabLabelOn: { fontFamily: fonts.extrabold, color: colors.gold },
  tabDot: { width: 4, height: 4, borderRadius: 2, backgroundColor: colors.goldFill },
}));
