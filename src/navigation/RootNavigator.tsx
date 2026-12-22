import { useEffect, useMemo, useRef } from 'react';
import { DarkTheme, DefaultTheme, NavigationContainer, createNavigationContainerRef } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';

import type { MainTabParamList, RootStackParamList } from './types';
import { useTheme } from '../theme';
import { TabBar } from '../components/app';
import LoginScreen from '../screens/auth/LoginScreen';
import SignUpScreen from '../screens/auth/SignUpScreen';
import ForgotPasswordScreen from '../screens/auth/ForgotPasswordScreen';
import VerifyEmailScreen from '../screens/auth/VerifyEmailScreen';
import TermsScreen from '../screens/onboarding/TermsScreen';
import SportSelectScreen from '../screens/onboarding/SportSelectScreen';
import PositionSelectScreen from '../screens/onboarding/PositionSelectScreen';
import AthleteProfileScreen from '../screens/onboarding/AthleteProfileScreen';
import TrainingGoalScreen from '../screens/onboarding/TrainingGoalScreen';
import SeasonScreen from '../screens/onboarding/SeasonScreen';
import ProgramBuildScreen from '../screens/onboarding/ProgramBuildScreen';
import DashboardScreen from '../screens/workout/DashboardScreen';
import WorkoutScreen from '../screens/workout/WorkoutScreen';
import SwapExerciseSheet from '../screens/workout/SwapExerciseSheet';
import FormVideoModal from '../screens/workout/FormVideoModal';
import ThreeRMTestScreen from '../screens/workout/ThreeRMTestScreen';
import GameDayScreen from '../screens/workout/GameDayScreen';
import WorkoutCompleteScreen from '../screens/workout/WorkoutCompleteScreen';
import CalendarScreen from '../screens/calendar/CalendarScreen';
import EventSheet from '../screens/calendar/EventSheet';
import SkillsScreen from '../screens/calendar/SkillsScreen';
import PracticePlanScreen from '../screens/calendar/PracticePlanScreen';
import ArmCareScreen from '../screens/calendar/ArmCareScreen';
import ProgressScreen from '../screens/progress/ProgressScreen';
import CustomMetricSheet from '../screens/progress/CustomMetricSheet';
import LogMetricSheet from '../screens/progress/LogMetricSheet';
import NutritionScreen from '../screens/nutrition/NutritionScreen';
import AddFoodSheet from '../screens/nutrition/AddFoodSheet';
import RecipeScreen from '../screens/nutrition/RecipeScreen';
import RecipeBuilderScreen from '../screens/nutrition/RecipeBuilderScreen';
import SettingsScreen from '../screens/account/SettingsScreen';
import EditProfileScreen from '../screens/account/EditProfileScreen';
import ChangeSportScreen from '../screens/account/ChangeSportScreen';
import NotificationsScreen from '../screens/account/NotificationsScreen';
import SubscriptionScreen from '../screens/account/SubscriptionScreen';
import PaywallScreen from '../screens/account/PaywallScreen';
import DeleteAccountScreen from '../screens/account/DeleteAccountScreen';
import DeletionScheduledScreen from '../screens/account/DeletionScheduledScreen';
import ComingSoonScreen from '../screens/ComingSoonScreen';
import InboxPeekSheet from '../screens/inbox/InboxPeekSheet';
import InboxScreen from '../screens/inbox/InboxScreen';
import { useSession } from '../state/session';

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tabs = createBottomTabNavigator<MainTabParamList>();

export const navigationRef = createNavigationContainerRef<RootStackParamList>();

const AUTH_ROUTES: (keyof RootStackParamList)[] = ['Login', 'SignUp', 'ForgotPassword'];

/** Where an athlete without a subscription can still go once the 7-day trial is over (everything else is the paywall). */
const OPEN_WITHOUT_SUBSCRIPTION: (keyof RootStackParamList)[] = [
  ...AUTH_ROUTES,
  'VerifyEmail',
  'ProgramBuild',
  'Paywall',
  'Subscription',
  'Settings',
  'Notifications',
  'DeleteAccount',
  'DeletionScheduled',
];

const overlay = { presentation: 'transparentModal', animation: 'fade', contentStyle: { backgroundColor: 'transparent' } } as const;

function MainTabs() {
  return (
    <Tabs.Navigator tabBar={(props) => <TabBar {...props} />} screenOptions={{ headerShown: false, animation: 'fade' }}>
      <Tabs.Screen name="Home" component={DashboardScreen} />
      <Tabs.Screen
        name="WorkoutTab"
        component={ComingSoonScreen}
        listeners={({ navigation }) => ({
          // The Workout tab opens the full-screen session rather than switching tabs.
          tabPress: (e) => {
            e.preventDefault();
            navigation.getParent()?.navigate('Workout');
          },
        })}
      />
      <Tabs.Screen name="NutritionTab" component={NutritionScreen} />
      <Tabs.Screen name="CalendarTab" component={CalendarScreen} />
      <Tabs.Screen name="ProgressTab" component={ProgressScreen} />
    </Tabs.Navigator>
  );
}

export default function RootNavigator({ initialRouteName }: { initialRouteName: keyof RootStackParamList }) {
  const { colors, scheme } = useTheme();
  const theme = useMemo(() => {
    const base = scheme === 'dark' ? DarkTheme : DefaultTheme;
    return { ...base, colors: { ...base.colors, background: colors.bg, card: colors.bg, primary: colors.gold, text: colors.text } };
  }, [colors, scheme]);
  const { status, me } = useSession();
  // Subscription required and none active (the trial never started, or it ended): the paywall, until they subscribe.
  const locked =
    status === 'signedIn' && !!me?.profile && !me.profile.deletion && me.profile.onboarding.nextStep === null && me.billing.premiumRequired && !me.billing.premium;

  // The session ended without the user asking (refresh token expired or revoked elsewhere).
  useEffect(() => {
    if (status !== 'signedOut' || !navigationRef.isReady()) return;
    const current = navigationRef.getCurrentRoute()?.name;
    if (current && !AUTH_ROUTES.includes(current as keyof RootStackParamList)) navigationRef.reset({ index: 0, routes: [{ name: 'Login' }] });
  }, [status]);

  // Navigation callbacks read this ref: a reset right after the account updates
  // would otherwise see the previous render's value and bounce back to the paywall.
  const lockedRef = useRef(locked);
  const wasLocked = useRef(locked);

  useEffect(() => {
    lockedRef.current = locked;
    if (!navigationRef.isReady()) return;
    const current = navigationRef.getCurrentRoute()?.name;
    if (locked) {
      if (current && !OPEN_WITHOUT_SUBSCRIPTION.includes(current as keyof RootStackParamList)) navigationRef.reset({ index: 0, routes: [{ name: 'Paywall' }] });
    } else if (wasLocked.current && current === 'Paywall') {
      // Just subscribed (or granted access): the paywall has nothing to go back to, so open the app.
      navigationRef.reset({ index: 0, routes: [{ name: 'Main' }] });
    }
    wasLocked.current = locked;
  }, [locked, me]);

  return (
    <NavigationContainer
      ref={navigationRef}
      theme={theme}
      onReady={() => {
        if (lockedRef.current) navigationRef.reset({ index: 0, routes: [{ name: 'Paywall' }] });
      }}
      onStateChange={() => {
        const current = navigationRef.getCurrentRoute()?.name;
        if (lockedRef.current && current && !OPEN_WITHOUT_SUBSCRIPTION.includes(current as keyof RootStackParamList))
          navigationRef.reset({ index: 0, routes: [{ name: 'Paywall' }] });
      }}
    >
      <Stack.Navigator initialRouteName={initialRouteName} screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }}>
        <Stack.Screen name="Login" component={LoginScreen} />
        <Stack.Screen name="SignUp" component={SignUpScreen} />
        <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />
        <Stack.Screen name="VerifyEmail" component={VerifyEmailScreen} options={{ gestureEnabled: false }} />
        <Stack.Screen name="Terms" component={TermsScreen} />
        <Stack.Screen name="SportSelect" component={SportSelectScreen} />
        <Stack.Screen name="PositionSelect" component={PositionSelectScreen} />
        <Stack.Screen name="AthleteProfile" component={AthleteProfileScreen} />
        <Stack.Screen name="TrainingGoal" component={TrainingGoalScreen} />
        <Stack.Screen name="Season" component={SeasonScreen} />
        <Stack.Screen name="ProgramBuild" component={ProgramBuildScreen} options={{ gestureEnabled: false }} />

        <Stack.Screen name="Main" component={MainTabs} options={{ gestureEnabled: false, animation: 'fade' }} />
        <Stack.Screen name="Workout" component={WorkoutScreen} />
        <Stack.Screen name="SwapExercise" component={SwapExerciseSheet} options={overlay} />
        <Stack.Screen name="FormVideo" component={FormVideoModal} options={overlay} />
        <Stack.Screen name="ThreeRMTest" component={ThreeRMTestScreen} />
        <Stack.Screen name="GameDay" component={GameDayScreen} />
        <Stack.Screen name="WorkoutComplete" component={WorkoutCompleteScreen} options={{ gestureEnabled: false, animation: 'fade' }} />

        <Stack.Screen name="EventSheet" component={EventSheet} options={overlay} />
        <Stack.Screen name="Skills" component={SkillsScreen} />
        <Stack.Screen name="PracticePlan" component={PracticePlanScreen} />
        <Stack.Screen name="ArmCare" component={ArmCareScreen} />
        <Stack.Screen name="AddFood" component={AddFoodSheet} options={overlay} />
        <Stack.Screen name="Recipe" component={RecipeScreen} />
        <Stack.Screen name="RecipeBuilder" component={RecipeBuilderScreen} />
        <Stack.Screen name="LogMetric" component={LogMetricSheet} options={overlay} />
        <Stack.Screen name="CustomMetric" component={CustomMetricSheet} options={overlay} />
        <Stack.Screen name="Settings" component={SettingsScreen} />
        <Stack.Screen name="EditProfile" component={EditProfileScreen} />
        <Stack.Screen name="ChangeSport" component={ChangeSportScreen} />
        <Stack.Screen name="Notifications" component={NotificationsScreen} />
        <Stack.Screen name="InboxPeek" component={InboxPeekSheet} options={overlay} />
        <Stack.Screen name="Inbox" component={InboxScreen} />
        <Stack.Screen name="Subscription" component={SubscriptionScreen} />
        <Stack.Screen name="Paywall" component={PaywallScreen} options={{ presentation: 'fullScreenModal' }} />
        <Stack.Screen name="DeleteAccount" component={DeleteAccountScreen} />
        <Stack.Screen name="DeletionScheduled" component={DeletionScheduledScreen} options={{ gestureEnabled: false }} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
