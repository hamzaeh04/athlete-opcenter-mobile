import { StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import type { RootStackParamList } from '../../navigation/types';
import { colors, fonts } from '../../theme';
import { PrimaryButton } from '../../components/ui';
import { IconTile, Radio, SelectCard, StepScreen, StepTitle } from '../../components/onboarding';
import { Goal, GOAL_LABEL, useOnboarding } from '../../state/onboarding';
import type { IconComponent } from '../../assets/icons';
import { GoalFat, GoalHealth, GoalMuscle, GoalPerformance } from '../../assets/icons';

type Props = NativeStackScreenProps<RootStackParamList, 'TrainingGoal'>;

const GOALS: { id: Goal; icon: IconComponent; blurb: string }[] = [
  { id: 'muscle', icon: GoalMuscle, blurb: 'Hypertrophy-focused sets & surplus meals' },
  { id: 'fat', icon: GoalFat, blurb: 'Conditioning bias & lean meal plans' },
  { id: 'performance', icon: GoalPerformance, blurb: 'Speed, power & sport-specific strength' },
  { id: 'health', icon: GoalHealth, blurb: 'Balanced training & recovery' },
];

export default function TrainingGoalScreen({ navigation }: Props) {
  const { state, update } = useOnboarding();

  return (
    <StepScreen
      step={6}
      onBack={navigation.goBack}
      footer={<PrimaryButton label="Continue" onPress={() => navigation.navigate('Season')} />}
    >
      <StepTitle title="What's your main goal?" subtitle="Pick one. You can change it later in Settings." gap={22} />

      <View style={s.grid}>
        {GOALS.map(({ id, icon: Icon, blurb }) => {
          const selected = state.goal === id;
          return (
            <SelectCard key={id} selected={selected} onPress={() => update({ goal: id })} style={s.card}>
              <IconTile size={56} radius={16}>
                <Icon width={28} height={28} />
              </IconTile>
              <View style={{ flex: 1, justifyContent: 'flex-end' }}>
                <Text style={[s.title, selected && { color: colors.gold }]}>{GOAL_LABEL[id]}</Text>
              </View>
              <Text style={s.blurb}>{blurb}</Text>
              <View style={s.radio}>
                <Radio selected={selected} />
              </View>
            </SelectCard>
          );
        })}
      </View>
    </StepScreen>
  );
}

const s = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  card: { width: '48.2%', flexGrow: 1, flexBasis: '45%', height: 196, padding: 16 },
  title: { fontFamily: fonts.extrabold, fontSize: 18, lineHeight: 22, color: colors.text },
  blurb: { fontFamily: fonts.regular, fontSize: 12, lineHeight: 16, color: colors.textHint, paddingTop: 6 },
  radio: { position: 'absolute', top: 14, right: 14 },
});
