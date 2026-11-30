import { useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import type { RootStackParamList } from '../../navigation/types';
import { colors, fonts, goldDiagonal, radii } from '../../theme';
import { PrimaryButton } from '../../components/ui';
import { Footer, IconSquare } from '../../components/app';
import { Radio } from '../../components/onboarding';
import { Plan, PRICES, useAccount } from '../../state/account';
import type { IconComponent } from '../../assets/icons';
import { CloseSm, FeatCalendar, FeatMeals, FeatTrophy, FeatWorkouts, LogoMarkSm, PayTargetLeft, PayTargetRight, StarGold } from '../../assets/icons';

type Props = NativeStackScreenProps<RootStackParamList, 'Paywall'>;

const TERMS_URL = 'https://athleteopcenter.com/terms';
const PRIVACY_URL = 'https://athleteopcenter.com/privacy';

const FEATURES: { icon: IconComponent; text: string }[] = [
  { icon: FeatWorkouts, text: 'Sport & position-specific workouts' },
  { icon: FeatTrophy, text: 'Weight recommendations & 3RM tracking' },
  { icon: FeatMeals, text: 'Daily meal plans & nutrition timing' },
  { icon: FeatCalendar, text: 'Calendar, Skills plans & Game Day mode' },
];

export default function PaywallScreen({ navigation, route }: Props) {
  const { subscribe } = useAccount();
  const [plan, setPlan] = useState<Plan>(route.params?.plan ?? 'annual');
  const close = () => (navigation.canGoBack() ? navigation.goBack() : navigation.reset({ index: 0, routes: [{ name: 'Main' }] }));

  const buy = () => {
    // TODO: start the App Store / Google Play purchase here.
    subscribe(plan);
    navigation.reset({ index: 0, routes: [{ name: 'Main' }] });
  };

  return (
    <SafeAreaView style={s.screen} edges={['top', 'left', 'right']}>
      <View style={s.top}>
        <IconSquare icon={CloseSm} tone="surface" size={40} onPress={close} label="Close" />
      </View>
      <ScrollView contentContainerStyle={s.body} showsVerticalScrollIndicator={false}>
        <View style={s.hero}>
          <Svg style={StyleSheet.absoluteFill} viewBox="0 0 342 128" preserveAspectRatio="none">
            <Defs>
              <RadialGradient id="p" cx="171" cy="76.8" rx="260" ry="160" gradientUnits="userSpaceOnUse">
                <Stop offset="0" stopColor="#2e250a" />
                <Stop offset="0.7" stopColor={colors.surface} />
              </RadialGradient>
            </Defs>
            <Rect width="342" height="128" fill="url(#p)" />
          </Svg>
          <PayTargetLeft width={140} height={140} style={{ position: 'absolute', left: -20, top: -20, opacity: 0.5 }} />
          <PayTargetRight width={170} height={170} style={{ position: 'absolute', left: 200, top: -4, opacity: 0.5 }} />
          <View style={s.markShadow}>
            <LinearGradient colors={['#0f0f18', colors.bg]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.mark}>
              <LogoMarkSm width={84} height={84} style={StyleSheet.absoluteFill} />
              <Text style={[s.markText, { top: 9.09, fontFamily: fonts.black, fontSize: 9.1, letterSpacing: 1.4, opacity: 0.8 }]}>ATHLETE</Text>
              <Text style={[s.markText, { top: 28, fontFamily: fonts.black, fontSize: 25.2, lineHeight: 25.2 }]}>A</Text>
              <Text style={[s.markText, { top: 68.59, fontFamily: fonts.extrabold, fontSize: 8.4, letterSpacing: 1 }]}>OPCENTER</Text>
            </LinearGradient>
          </View>
          <View style={s.pro}>
            <StarGold width={11} height={11} />
            <Text style={s.proText}>PRO</Text>
          </View>
        </View>

        <Text style={s.title}>
          Unlock your training <Text style={{ color: colors.gold }}>command center</Text>
        </Text>

        {FEATURES.map(({ icon: Icon, text }) => (
          <View key={text} style={s.feature}>
            <View style={s.featureIcon}>
              <Icon width={15} height={15} />
            </View>
            <Text style={s.featureText}>{text}</Text>
          </View>
        ))}

        <PlanCard plan="annual" selected={plan === 'annual'} onPress={() => setPlan('annual')} />
        <PlanCard plan="monthly" selected={plan === 'monthly'} onPress={() => setPlan('monthly')} />

        <Text style={s.legal}>
          Subscription auto-renews unless cancelled at least 24 hours before the end of the period. [Store-required disclosure copy]
        </Text>
      </ScrollView>

      <Footer>
        <PrimaryButton label="Subscribe" onPress={buy} />
        <View style={s.links}>
          <Pressable onPress={buy} hitSlop={6}>
            <Text style={s.linkText}>Restore purchases</Text>
          </Pressable>
          <Pressable onPress={() => Linking.openURL(TERMS_URL)} hitSlop={6}>
            <Text style={s.linkText}>Terms</Text>
          </Pressable>
          <Pressable onPress={() => Linking.openURL(PRIVACY_URL)} hitSlop={6}>
            <Text style={s.linkText}>Privacy</Text>
          </Pressable>
        </View>
      </Footer>
    </SafeAreaView>
  );
}

function PlanCard({ plan, selected, onPress }: { plan: Plan; selected: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[s.plan, selected && { backgroundColor: colors.goldTint, borderColor: colors.gold }]}>
      <View style={{ paddingTop: 2 }}>
        <Radio selected={selected} />
      </View>
      <View style={{ flex: 1 }}>
        <View style={s.planHead}>
          <Text style={s.planName}>{plan === 'annual' ? 'Annual' : 'Monthly'}</Text>
          {plan === 'annual' ? (
            <LinearGradient {...goldDiagonal} style={s.save}>
              <Text style={s.saveText}>Best value · Save 33%</Text>
            </LinearGradient>
          ) : null}
        </View>
        <Text style={s.planPrice}>
          ${PRICES[plan].perMonth.toFixed(2)} <Text style={s.planPer}>/ month</Text>
        </Text>
        <Text style={s.planBilled}>{PRICES[plan].billed}</Text>
      </View>
    </Pressable>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  top: { flexDirection: 'row', justifyContent: 'flex-end', paddingTop: 4, paddingHorizontal: 16 },
  body: { paddingTop: 4, paddingHorizontal: 24, paddingBottom: 16 },
  hero: { height: 128, borderRadius: 22, borderWidth: 1, borderColor: 'rgba(212,160,23,0.3)', overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  markShadow: { borderRadius: 17, shadowColor: colors.gold, shadowOffset: { width: 0, height: 12 }, shadowOpacity: 0.18, shadowRadius: 36 },
  mark: { width: 84, height: 84, borderRadius: 17, borderWidth: 1, borderColor: colors.goldBorder, overflow: 'hidden' },
  markText: { position: 'absolute', left: 0, width: 82, textAlign: 'center', color: colors.gold },
  pro: {
    position: 'absolute',
    right: 12,
    top: 12,
    height: 24,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    borderRadius: 12,
    backgroundColor: colors.goldTint,
    borderWidth: 1,
    borderColor: 'rgba(212,160,23,0.3)',
  },
  proText: { fontFamily: fonts.bold, fontSize: 11, letterSpacing: 0.3, color: colors.gold },
  title: { fontFamily: fonts.extrabold, fontSize: 26, lineHeight: 31, letterSpacing: -0.5, color: colors.text, paddingTop: 14, paddingBottom: 8 },
  feature: { height: 34, flexDirection: 'row', alignItems: 'center', gap: 12 },
  featureIcon: { width: 26, height: 26, borderRadius: 8, backgroundColor: colors.goldTint, alignItems: 'center', justifyContent: 'center' },
  featureText: { fontFamily: fonts.regular, fontSize: 15, color: colors.text },
  plan: {
    marginTop: 10,
    flexDirection: 'row',
    gap: 14,
    padding: 16,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.divider,
    backgroundColor: colors.surface,
  },
  planHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  planName: { fontFamily: fonts.extrabold, fontSize: 17, color: colors.text },
  save: { height: 24, paddingHorizontal: 10, borderRadius: 12, justifyContent: 'center' },
  saveText: { fontFamily: fonts.bold, fontSize: 11, letterSpacing: 0.3, color: colors.bg },
  planPrice: { fontFamily: fonts.black, fontSize: 20, color: colors.text, paddingTop: 4 },
  planPer: { fontFamily: fonts.semibold, fontSize: 14, color: colors.textWarm },
  planBilled: { fontFamily: fonts.regular, fontSize: 12, color: colors.textCaption, paddingTop: 2 },
  legal: { fontFamily: fonts.regular, fontSize: 11, lineHeight: 15, color: colors.textFaint, paddingTop: 10 },
  links: { flexDirection: 'row', justifyContent: 'center', gap: 22, paddingTop: 12 },
  linkText: { fontFamily: fonts.bold, fontSize: 13, color: colors.textMuted },
});
