import { Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useStepBack } from './useStepBack';

import type { RootStackParamList } from '../../navigation/types';
import { fonts, radii, makeStyles } from '../../theme';
import { FormError, PrimaryButton } from '../../components/ui';
import { Badge, Chip, StepScreen, StepTitle } from '../../components/onboarding';
import { SPORTS, useOnboarding } from '../../state/onboarding';
import { useSession } from '../../state/session';
import { useSubmit } from '../../state/useSubmit';

type Props = NativeStackScreenProps<RootStackParamList, 'PositionSelect'>;

export default function PositionSelectScreen({ navigation }: Props) {
  const s = useStyles();
  const back = useStepBack('PositionSelect');
  const { state, update } = useOnboarding();
  const allPicked = state.sports.length > 0 && state.sports.every((id) => state.positions[id]);
  const session = useSession();
  const { busy, error, submit } = useSubmit();

  const next = () =>
    submit(async () => {
      await session.updateProfile({ positions: state.positions as Record<string, string> });
      navigation.navigate('AthleteProfile');
    });

  return (
    <StepScreen
      step={4}
      onBack={back}
      footer={
        <>
          <FormError message={error} />
          <PrimaryButton label={busy ? 'Saving…' : 'Continue'} loading={busy} disabled={!allPicked || busy} onPress={next} />
        </>
      }
    >
      <StepTitle title="What position do you play?" subtitle="This tailors your exercises and drills." />

      {state.sports.map((id) => {
        const sport = SPORTS[id];
        const picked = state.positions[id];
        const Icon = sport.iconSm;
        return (
          <View key={id} style={s.card}>
            <View style={s.head}>
              <Icon width={22} height={22} />
              <Text style={s.name}>{sport.name}</Text>
              <View style={{ flex: 1, alignItems: 'flex-end' }}>{picked ? <Badge label={picked} tone="gold" /> : null}</View>
            </View>
            <View style={s.chips}>
              {sport.positions.map((p) => (
                <Chip
                  key={p}
                  label={p}
                  selected={picked === p}
                  onPress={() => update({ positions: { ...state.positions, [id]: p } })}
                />
              ))}
            </View>
          </View>
        );
      })}
    </StepScreen>
  );
}

const useStyles = makeStyles((colors) => ({
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.divider,
    borderRadius: radii.card,
    paddingTop: 16,
    paddingBottom: 18,
    paddingHorizontal: 16,
    marginBottom: 14,
  },
  head: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  name: { fontFamily: fonts.extrabold, fontSize: 17, color: colors.text },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingTop: 14 },
}));
