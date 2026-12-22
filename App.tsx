import { useEffect } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { useFonts } from 'expo-font';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import RootNavigator from './src/navigation/RootNavigator';
import { OnboardingProvider } from './src/state/onboarding';
import { SessionProvider, useSession } from './src/state/session';
import { TrainingProvider } from './src/state/training';
import { WorkoutProvider } from './src/state/workout';
import { CalendarProvider } from './src/state/calendar';
import { SkillsProvider } from './src/state/skills';
import { ProgressProvider } from './src/state/progress';
import { NutritionProvider } from './src/state/nutrition';
import { AccountProvider } from './src/state/account';
import { setupNotificationHandling } from './src/notifications/push';
import { fontAssets, fonts, ThemeProvider, useTheme } from './src/theme';

// The splash stays up until fonts are in and the stored session is checked,
// so the first thing the athlete sees is their real screen, not a spinner.
SplashScreen.preventAutoHideAsync().catch(() => undefined);
// Reminders arriving while the app is open show as banners.
setupNotificationHandling();
SplashScreen.setOptions({ fade: true, duration: 250 });

export default function App() {
  return (
    <ThemeProvider>
      <ThemedApp />
    </ThemeProvider>
  );
}

function ThemedApp() {
  const { colors, scheme } = useTheme();
  const [fontsLoaded] = useFonts(fontAssets);

  if (!fontsLoaded) return <View style={{ flex: 1, backgroundColor: colors.bg }} />;

  return (
    <SafeAreaProvider>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <OnboardingProvider>
        <SessionProvider>
          <TrainingProvider>
          <WorkoutProvider>
            <CalendarProvider>
              <SkillsProvider>
                <ProgressProvider>
                  <NutritionProvider>
                    <AccountProvider>
                      <SessionGate />
                    </AccountProvider>
                  </NutritionProvider>
                </ProgressProvider>
              </SkillsProvider>
            </CalendarProvider>
          </WorkoutProvider>
          </TrainingProvider>
        </SessionProvider>
      </OnboardingProvider>
    </SafeAreaProvider>
  );
}

/** Waits for the stored session to be checked, so the first screen is the right one. */
function SessionGate() {
  const { colors } = useTheme();
  const { status, homeRoute, retry } = useSession();

  useEffect(() => {
    if (status !== 'loading') SplashScreen.hide();
  }, [status]);

  if (status === 'loading') {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color={colors.gold} />
      </View>
    );
  }

  if (status === 'offline') {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 16 }}>
        <Text style={{ fontFamily: fonts.extrabold, fontSize: 19, color: colors.text, textAlign: 'center' }}>Can't reach AthleteOpCenter</Text>
        <Text style={{ fontFamily: fonts.regular, fontSize: 14, color: colors.textMuted, textAlign: 'center' }}>
          Check your connection and try again.
        </Text>
        <Pressable onPress={retry} hitSlop={12}>
          <Text style={{ fontFamily: fonts.bold, fontSize: 15, color: colors.gold }}>Try again</Text>
        </Pressable>
      </View>
    );
  }

  return <RootNavigator initialRouteName={status === 'signedIn' ? homeRoute : 'Login'} />;
}
