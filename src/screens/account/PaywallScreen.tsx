import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Linking, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import type { RootStackParamList } from '../../navigation/types';
import { fonts, goldDiagonal, radii, makeStyles, useTheme } from '../../theme';
import { PrimaryButton } from '../../components/ui';
import { Footer, IconSquare } from '../../components/app';
import { Radio } from '../../components/onboarding';
import { errorMessage, useSession } from '../../state/session';
import { Plan, useAccount } from '../../state/account';
import type { PlanOffer } from '../../billing/purchases';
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
  const { colors } = useTheme();
  const s = useStyles();
  const { offers, loadOffers, purchase, restorePurchases, state } = useAccount();
  const { signOut } = useSession();
  // The trial is over (or never started) and a subscription is required: no way past this screen but subscribing.
  const locked = state.premiumRequired && !state.premium;
  const [plan, setPlan] = useState<Plan>(route.params?.plan ?? 'annual');
  const [busy, setBusy] = useState<'buy' | 'restore' | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const close = () => (navigation.canGoBack() ? navigation.goBack() : navigation.reset({ index: 0, routes: [{ name: 'Main' }] }));
  // When locked, the navigator opens the app itself as soon as the account shows the subscription.
  const done = () => {
    if (!locked) navigation.reset({ index: 0, routes: [{ name: 'Main' }] });
  };

  useEffect(() => {
    if (offers) return;
    loadOffers().catch((error) => setLoadError(errorMessage(error)));
  }, [offers, loadOffers]);

  const offerFor = (p: Plan) => offers?.find((o) => o.plan === (p === 'annual' ? 'yearly' : 'monthly')) ?? null;
  const selected = offerFor(plan);
  const unavailable = offers !== null && offers.length === 0;
  const trial = selected?.trial;

  const buy = async () => {
    if (!selected || busy) return;
    setBusy('buy');
    try {
      const result = await purchase(plan);
      if (result === 'done') done();
      else if (result === 'pending')
        Alert.alert(
          'Purchase received',
          'Your subscription is being activated. This usually takes a few seconds; the app opens as soon as it is ready. If it takes longer, tap Restore purchases.',
        );
    } catch (error) {
      Alert.alert('Purchase failed', errorMessage(error));
    } finally {
      setBusy(null);
    }
  };

  const restore = async () => {
    if (busy) return;
    setBusy('restore');
    try {
      const found = await restorePurchases();
      if (found) done();
      else Alert.alert('Nothing to restore', 'No active subscription was found for this store account.');
    } catch (error) {
      Alert.alert('Restore failed', errorMessage(error));
    } finally {
      setBusy(null);
    }
  };

  return (
    <SafeAreaView style={s.screen} edges={['top', 'left', 'right']}>
      <View style={s.top}>
        {locked ? null : <IconSquare icon={CloseSm} tone="surface" size={40} onPress={close} label="Close" />}
      </View>
      <ScrollView contentContainerStyle={s.body} showsVerticalScrollIndicator={false}>
        <View style={s.hero}>
          <Svg style={StyleSheet.absoluteFill} viewBox="0 0 342 128" preserveAspectRatio="none">
            <Defs>
              <RadialGradient id="p" cx="171" cy="76.8" rx="260" ry="160" gradientUnits="userSpaceOnUse">
                <Stop offset="0" stopColor={colors.paywallGlow} />
                <Stop offset="0.7" stopColor={colors.surface} />
              </RadialGradient>
            </Defs>
            <Rect width="342" height="128" fill="url(#p)" />
          </Svg>
          <PayTargetLeft width={140} height={140} style={{ position: 'absolute', left: -20, top: -20, opacity: 0.5 }} />
          <PayTargetRight width={170} height={170} style={{ position: 'absolute', left: 200, top: -4, opacity: 0.5 }} />
          <View style={s.markShadow}>
            <LinearGradient colors={['#0f0f18', '#0a0a0f']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.mark}>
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

        {offers === null && !loadError ? (
          <ActivityIndicator color={colors.gold} style={{ paddingVertical: 28 }} />
        ) : unavailable || loadError ? (
          <View style={s.plan}>
            <Text style={s.planName}>Plans aren’t available here</Text>
            <Text style={s.planBilled}>
              {loadError ?? 'Subscriptions work in the installed AthleteOpCenter app from the App Store or Google Play, not in this preview.'}
            </Text>
          </View>
        ) : (
          <>
            <PlanCard plan="annual" offer={offerFor('annual')} selected={plan === 'annual'} onPress={() => setPlan('annual')} />
            <PlanCard plan="monthly" offer={offerFor('monthly')} selected={plan === 'monthly'} onPress={() => setPlan('monthly')} />
          </>
        )}

        <Text style={s.legal}>
          {trial ? `Free for ${trial}, then ${selected?.priceString} ${plan === 'annual' ? 'per year' : 'per month'}. ` : ''}
          Payment is charged to your {Platform.OS === 'ios' ? 'Apple ID' : 'Google Play'} account. The subscription renews automatically unless cancelled at least 24
          hours before the end of the current period. Manage or cancel it in your store account settings.
        </Text>
      </ScrollView>

      <Footer>
        <PrimaryButton
          label={busy === 'buy' ? 'Opening the store…' : trial ? `Start ${trial} free` : state.status === 'cancelled' ? 'Resubscribe' : 'Subscribe'}
          onPress={buy}
          disabled={!selected || busy !== null}
        />
        <View style={s.links}>
          <Pressable onPress={restore} hitSlop={6} disabled={busy !== null}>
            <Text style={s.linkText}>{busy === 'restore' ? 'Restoring…' : 'Restore purchases'}</Text>
          </Pressable>
          <Pressable onPress={() => Linking.openURL(TERMS_URL)} hitSlop={6}>
            <Text style={s.linkText}>Terms</Text>
          </Pressable>
          <Pressable onPress={() => Linking.openURL(PRIVACY_URL)} hitSlop={6}>
            <Text style={s.linkText}>Privacy</Text>
          </Pressable>
        </View>
        {locked ? (
          <View style={s.links}>
            <Pressable
              onPress={async () => {
                await signOut();
                navigation.reset({ index: 0, routes: [{ name: 'Login' }] });
              }}
              hitSlop={6}
            >
              <Text style={s.linkText}>Log out</Text>
            </Pressable>
            <Pressable onPress={() => navigation.navigate('DeleteAccount')} hitSlop={6}>
              <Text style={s.linkText}>Delete account</Text>
            </Pressable>
          </View>
        ) : null}
      </Footer>
    </SafeAreaView>
  );
}

function PlanCard({ plan, offer, selected, onPress }: { plan: Plan; offer: PlanOffer | null; selected: boolean; onPress: () => void }) {
  const { colors } = useTheme();
  const s = useStyles();
  if (!offer) return null;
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
              <Text style={s.saveText}>Best value</Text>
            </LinearGradient>
          ) : null}
        </View>
        <Text style={s.planPrice}>
          {offer.perMonthString} <Text style={s.planPer}>/ month</Text>
        </Text>
        <Text style={s.planBilled}>
          {plan === 'annual' ? `Billed annually (${offer.priceString} / year)` : 'Billed monthly'}
          {offer.trial ? ` · ${offer.trial} free trial` : ''}
        </Text>
      </View>
    </Pressable>
  );
}

const useStyles = makeStyles((colors) => ({
  screen: { flex: 1, backgroundColor: colors.bg },
  top: { flexDirection: 'row', justifyContent: 'flex-end', paddingTop: 4, paddingHorizontal: 16 },
  body: { paddingTop: 4, paddingHorizontal: 24, paddingBottom: 16 },
  hero: { height: 128, borderRadius: 22, borderWidth: 1, borderColor: 'rgba(212,160,23,0.3)', overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  markShadow: { borderRadius: 17, shadowColor: colors.goldFill, shadowOffset: { width: 0, height: 12 }, shadowOpacity: 0.18, shadowRadius: 36 },
  mark: { width: 84, height: 84, borderRadius: 17, borderWidth: 1, borderColor: colors.goldBorder, overflow: 'hidden' },
  markText: { position: 'absolute', left: 0, width: 82, textAlign: 'center', color: colors.goldFill },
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
  saveText: { fontFamily: fonts.bold, fontSize: 11, letterSpacing: 0.3, color: colors.onGold },
  planPrice: { fontFamily: fonts.black, fontSize: 20, color: colors.text, paddingTop: 4 },
  planPer: { fontFamily: fonts.semibold, fontSize: 14, color: colors.textWarm },
  planBilled: { fontFamily: fonts.regular, fontSize: 12, color: colors.textCaption, paddingTop: 2 },
  legal: { fontFamily: fonts.regular, fontSize: 11, lineHeight: 15, color: colors.textFaint, paddingTop: 10 },
  links: { flexDirection: 'row', justifyContent: 'center', gap: 22, paddingTop: 12 },
  linkText: { fontFamily: fonts.bold, fontSize: 13, color: colors.textMuted },
}));
