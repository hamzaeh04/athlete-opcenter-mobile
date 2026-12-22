import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Linking, Platform, Pressable, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import type { RootStackParamList } from '../../navigation/types';
import { fonts, makeStyles } from '../../theme';
import { OutlineButton } from '../../components/ui';
import { AppScreen, Card, GlowCard, LinkText } from '../../components/app';
import { errorMessage, useSession } from '../../state/session';
import { longDate, useAccount } from '../../state/account';
import { CheckGreenXs, ClockGrey, CrownGold, LockBlue, WarningOrangeSm } from '../../assets/icons';

type Props = NativeStackScreenProps<RootStackParamList, 'Subscription'>;

const STORE_SUBSCRIPTIONS =
  Platform.OS === 'ios' ? 'https://apps.apple.com/account/subscriptions' : 'https://play.google.com/store/account/subscriptions';

const STORE_NAMES: Record<string, string> = {
  app_store: 'App Store',
  mac_app_store: 'App Store',
  play_store: 'Google Play',
  stripe: 'web',
  promotional: 'AthleteOpCenter',
  admin: 'AthleteOpCenter',
  test_store: 'Test Store',
};

export default function SubscriptionScreen({ navigation }: Props) {
  const s = useStyles();
  const { state, restorePurchases } = useAccount();
  const { refresh } = useSession();
  const [restoring, setRestoring] = useState(false);
  // The status can change outside the app (renewal, billing problem, cancellation): check once each time the
  // screen opens. `refresh` changes identity with the session, so it is read through a ref to run only on focus.
  const refreshRef = useRef(refresh);
  useEffect(() => {
    refreshRef.current = refresh;
  }, [refresh]);
  useFocusEffect(
    useCallback(() => {
      refreshRef.current().catch(() => undefined);
    }, []),
  );
  const store = state.store ? (STORE_NAMES[state.store.toLowerCase()] ?? state.store) : Platform.OS === 'ios' ? 'App Store' : 'Google Play';
  const other = state.plan === 'annual' ? 'monthly' : 'annual';
  const granted = state.store === 'admin' || state.store === 'promotional';

  const restore = async () => {
    setRestoring(true);
    try {
      const found = await restorePurchases();
      Alert.alert(found ? 'Subscription restored' : 'Nothing to restore', found ? 'Your subscription is active on this account.' : 'No active subscription was found for this store account.');
    } catch (error) {
      Alert.alert('Restore failed', errorMessage(error));
    } finally {
      setRestoring(false);
    }
  };

  return (
    <AppScreen title="Subscription" onBack={navigation.goBack} bodyStyle={{ paddingHorizontal: 24, paddingTop: 16 }}>
      {state.status === 'none' ? (
        <Card style={s.state}>
          <View style={[s.stateIcon, { backgroundColor: 'rgba(127,167,255,0.13)' }]}>
            <LockBlue width={17} height={17} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={s.stateTitle}>Not subscribed</Text>
            <Text style={s.stateBody}>Unlock workouts, nutrition and progress tracking.</Text>
            <Pressable style={s.goldOutline} onPress={() => navigation.navigate('Paywall')}>
              <Text style={s.goldOutlineText}>See plans</Text>
            </Pressable>
          </View>
        </Card>
      ) : (
        <>
          <GlowCard style={{ padding: 18 }}>
            <View style={s.rowBetween}>
              <View style={s.planName}>
                <CrownGold width={18} height={18} />
                <Text style={s.planTitle}>
                  AthleteOpCenter {granted ? 'Pro' : state.plan === 'annual' ? 'Annual' : state.plan === 'monthly' ? 'Monthly' : 'Pro'}
                </Text>
              </View>
              {state.status === 'active' ? (
                <View style={s.active}>
                  <CheckGreenXs width={12} height={12} />
                  <Text style={s.activeText}>Active</Text>
                </View>
              ) : null}
            </View>
            <Text style={s.billing}>
              {granted
                ? state.renewsOn
                  ? `Free access until ${longDate(state.renewsOn)}`
                  : 'Free access'
                : `${state.plan === 'annual' ? 'Billed annually' : 'Billed monthly'}${
                    state.renewsOn ? ` · ${state.status === 'cancelled' ? 'ends' : 'renews'} ${longDate(state.renewsOn)}` : ''
                  } · via ${store}`}
            </Text>
          </GlowCard>

          {state.status === 'active' && !granted ? (
            <>
              <View style={{ paddingTop: 12 }}>
                <OutlineButton label={`Switch to ${other}`} height={44} textStyle={{ fontSize: 14 }} onPress={() => navigation.navigate('Paywall', { plan: other })} />
              </View>
              <Pressable style={s.cancel} onPress={() => Linking.openURL(STORE_SUBSCRIPTIONS)}>
                <Text style={s.cancelText}>Cancel subscription</Text>
              </Pressable>
              <Text style={s.hint}>Cancelling opens your {store} subscriptions. Access continues until the end of the paid period.</Text>
            </>
          ) : null}

          {state.status === 'grace' ? (
            <Card style={[s.state, { marginTop: 12 }]}>
              <View style={[s.stateIcon, { backgroundColor: 'rgba(240,140,46,0.13)' }]}>
                <WarningOrangeSm width={17} height={17} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={s.stateTitle}>Billing issue — grace period</Text>
                <Text style={s.stateBody}>Update your payment method{state.renewsOn ? ` before ${longDate(state.renewsOn)}` : ''} to keep access.</Text>
                <Pressable style={s.goldOutline} onPress={() => Linking.openURL(STORE_SUBSCRIPTIONS)}>
                  <Text style={s.goldOutlineText}>Update payment</Text>
                </Pressable>
              </View>
            </Card>
          ) : null}

          {state.status === 'cancelled' ? (
            <Card style={[s.state, { marginTop: 12 }]}>
              <View style={[s.stateIcon, { backgroundColor: 'rgba(154,154,154,0.13)' }]}>
                <ClockGrey width={17} height={17} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={s.stateTitle}>Cancelled</Text>
                <Text style={s.stateBody}>{state.renewsOn ? `Access until ${longDate(state.renewsOn)}. ` : ''}Resubscribe anytime.</Text>
                <Pressable style={s.goldOutline} onPress={() => navigation.navigate('Paywall', { plan: state.plan ?? 'annual' })}>
                  <Text style={s.goldOutlineText}>Resubscribe</Text>
                </Pressable>
              </View>
            </Card>
          ) : null}
        </>
      )}

      <View style={{ alignItems: 'center', paddingTop: 14 }}>
        <LinkText onPress={restoring ? undefined : restore}>{restoring ? 'Restoring…' : 'Restore purchases'}</LinkText>
      </View>
    </AppScreen>
  );
}

const useStyles = makeStyles((colors) => ({
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  planName: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  planTitle: { fontFamily: fonts.extrabold, fontSize: 16, color: colors.gold },
  active: { height: 24, flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, borderRadius: 12, backgroundColor: 'rgba(52,168,83,0.14)' },
  activeText: { fontFamily: fonts.bold, fontSize: 11, letterSpacing: 0.3, color: colors.success },
  billing: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 19, color: colors.textWarm, paddingTop: 10 },
  hint: { fontFamily: fonts.regular, fontSize: 12, lineHeight: 17, color: colors.textHint, paddingTop: 8 },
  cancel: {
    marginTop: 10,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(229,72,77,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelText: { fontFamily: fonts.extrabold, fontSize: 14, letterSpacing: 0.2, color: colors.dangerText },
  state: { flexDirection: 'row', gap: 12, paddingHorizontal: 16, paddingVertical: 14 },
  stateIcon: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  stateTitle: { fontFamily: fonts.extrabold, fontSize: 15, color: colors.text },
  stateBody: { fontFamily: fonts.regular, fontSize: 13, color: colors.textCaption, paddingTop: 3 },
  goldOutline: {
    marginTop: 10,
    alignSelf: 'flex-start',
    height: 36,
    paddingHorizontal: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.gold,
    justifyContent: 'center',
  },
  goldOutlineText: { fontFamily: fonts.extrabold, fontSize: 13, letterSpacing: 0.2, color: colors.gold },
}));
