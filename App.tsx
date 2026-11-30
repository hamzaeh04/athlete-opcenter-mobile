import { View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import RootNavigator from './src/navigation/RootNavigator';
import { OnboardingProvider } from './src/state/onboarding';
import { WorkoutProvider } from './src/state/workout';
import { CalendarProvider } from './src/state/calendar';
import { SkillsProvider } from './src/state/skills';
import { ProgressProvider } from './src/state/progress';
import { NutritionProvider } from './src/state/nutrition';
import { AccountProvider } from './src/state/account';
import { colors, fontAssets } from './src/theme';

export default function App() {
  const [fontsLoaded] = useFonts(fontAssets);

  if (!fontsLoaded) return <View style={{ flex: 1, backgroundColor: colors.bg }} />;

  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <OnboardingProvider>
        <WorkoutProvider>
          <CalendarProvider>
            <SkillsProvider>
              <ProgressProvider>
                <NutritionProvider>
                  <AccountProvider>
                    <RootNavigator />
                  </AccountProvider>
                </NutritionProvider>
              </ProgressProvider>
            </SkillsProvider>
          </CalendarProvider>
        </WorkoutProvider>
      </OnboardingProvider>
    </SafeAreaProvider>
  );
}
