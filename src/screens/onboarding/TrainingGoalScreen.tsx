import { Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useStepBack } from './useStepBack';

import type { RootStackParamList } from '../../navigation/types';
import { fonts, makeStyles, useTheme } from '../../theme';
import { FormError, PrimaryButton } from '../../components/ui';
import { IconTile, Radio, SelectCard, StepScreen, StepTitle } from '../../components/onboarding';
import { Goal, GOAL_LABEL, useOnboarding } from '../../state/onboarding';
import { useSession } from '../../state/session';
import { useSubmit } from '../../state/useSubmit';
import type { IconComponent } from '../../assets/icons';
import { DumbbellGold, GoalFat, GoalHealth, GoalMuscle, GoalPerformance } from '../../assets/icons';

type Props = NativeStackScreenProps<RootStackParamList, 'TrainingGoal'>;

/** Library v3 "Goal Parameters": each goal sets the sets, reps, rest and tempo of every workout. */
const GOALS: { id: Goal; icon: IconComponent; blurb: string }[] = [
  { id: 'gain_muscle', icon: GoalMuscle, blurb: 'Build muscle size with controlled, higher-volume sets' },
  { id: 'get_lean', icon: GoalFat, blurb: 'Faster pace and conditioning to cut body fat' },
  { id: 'get_stronger', icon: DumbbellGold, blurb: 'Heavy compound lifts for maximum strength' },
  { id: 'improve_speed', icon: GoalPerformance, blurb: 'Explosive power, sprints and plyometrics' },
  { id: 'more_flexibility', icon: GoalHealth, blurb: 'Range of motion, mobility and joint health' },
];

export default function TrainingGoalScreen({ navigation }: Props) {
  const { colors } = useTheme();
  const s = useStyles();
  const back = useStepBack('TrainingGoal');
  const { state, update } = useOnboarding();
  const session = useSession();
  const { busy, error, submit } = useSubmit();

  const next = () =>
    submit(async () => {
      await session.updateProfile({ goal: state.goal });
      navigation.navigate('Season');
    });

  return (
    <StepScreen
      step={6}
      onBack={back}
      footer={
        <>
          <FormError message={error} />
          <PrimaryButton label={busy ? 'Saving…' : 'Continue'} loading={busy} disabled={busy} onPress={next} />
        </>
      }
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

const useStyles = makeStyles((colors) => ({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  // Two per row; the fifth card spans the row.
  card: { width: '48.2%', flexGrow: 1, flexBasis: '45%', height: 196, padding: 16 },
  title: { fontFamily: fonts.extrabold, fontSize: 18, lineHeight: 22, color: colors.text },
  blurb: { fontFamily: fonts.regular, fontSize: 12, lineHeight: 16, color: colors.textHint, paddingTop: 6 },
  radio: { position: 'absolute', top: 14, right: 14 },
}));
