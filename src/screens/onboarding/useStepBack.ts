import { Alert } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import type { RootStackParamList } from '../../navigation/types';
import { useSession } from '../../state/session';

/** The onboarding steps in order: "Back" goes to the one before, even when the app reopened mid-way. */
const PREVIOUS: Partial<Record<keyof RootStackParamList, keyof RootStackParamList>> = {
  SportSelect: 'Terms',
  PositionSelect: 'SportSelect',
  AthleteProfile: 'PositionSelect',
  TrainingGoal: 'AthleteProfile',
  Season: 'TrainingGoal',
};

/**
 * Back on an onboarding step. Resuming onboarding opens a step with nothing
 * behind it, so this goes to the previous step instead of doing nothing; on
 * the first step (Terms) it offers to log out.
 */
export function useStepBack(step: keyof RootStackParamList) {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const session = useSession();
  return () => {
    if (navigation.canGoBack()) {
      navigation.goBack();
      return;
    }
    const previous = PREVIOUS[step];
    if (previous) {
      navigation.reset({ index: 0, routes: [{ name: previous }] });
      return;
    }
    Alert.alert('Log out?', 'You can log back in and continue setting up your account where you left off.', [
      { text: 'Stay', style: 'cancel' },
      {
        text: 'Log out',
        onPress: async () => {
          await session.signOut();
          navigation.reset({ index: 0, routes: [{ name: 'Login' }] });
        },
      },
    ]);
  };
}
