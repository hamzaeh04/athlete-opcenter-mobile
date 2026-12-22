import { Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useStepBack } from './useStepBack';

import type { RootStackParamList } from '../../navigation/types';
import { fonts, makeStyles, useTheme } from '../../theme';
import { FormError, PrimaryButton } from '../../components/ui';
import { Badge, Chip, IconTile, Radio, SectionLabel, SelectCard, StepScreen, StepTitle } from '../../components/onboarding';
import { COMING_SOON, SPORTS, SPORT_ORDER, SportId, useOnboarding } from '../../state/onboarding';
import { useSession } from '../../state/session';
import { useSubmit } from '../../state/useSubmit';

type Props = NativeStackScreenProps<RootStackParamList, 'SportSelect'>;

export default function SportSelectScreen({ navigation }: Props) {
  const { colors } = useTheme();
  const s = useStyles();
  const back = useStepBack('SportSelect');
  const { state, update } = useOnboarding();

  // One sport at a time: picking another replaces it (its position goes with it).
  const choose = (id: SportId) => {
    if (state.sports.length === 1 && state.sports[0] === id) return;
    const position = state.positions[id];
    update({ sports: [id], positions: position ? { [id]: position } : {} });
  };
  const session = useSession();
  const { busy, error, submit } = useSubmit();

  // The sport drives the program.
  const next = () =>
    submit(async () => {
      await session.updateProfile({ sports: state.sports });
      navigation.navigate('PositionSelect');
    });

  return (
    <StepScreen
      step={3}
      onBack={back}
      footer={
        <>
          <FormError message={error} />
          <PrimaryButton label={busy ? 'Saving…' : 'Continue'} loading={busy} disabled={state.sports.length !== 1 || busy} onPress={next} />
        </>
      }
    >
      <StepTitle title="What sport do you play?" subtitle="Pick one. You can change it later in Settings." />

      {SPORT_ORDER.map((id) => {
        const sport = SPORTS[id];
        const selected = state.sports.length === 1 && state.sports[0] === id;
        const Icon = sport.icon;
        return (
          <SelectCard key={id} selected={selected} onPress={() => choose(id)} style={s.card}>
            <IconTile size={52} radius={14}>
              <Icon width={30} height={30} />
            </IconTile>
            <View style={{ flex: 1 }}>
              <Text style={[s.name, selected && { color: colors.gold }]}>{sport.name}</Text>
              <Text style={s.positions}>{sport.positions.join(', ')}</Text>
            </View>
            <Radio selected={selected} />
          </SelectCard>
        );
      })}

      <View style={s.soonHead}>
        <SectionLabel>Coming soon</SectionLabel>
        <Badge label={`${COMING_SOON.length} sports`} />
      </View>
      <View style={s.soonWrap}>
        {COMING_SOON.map((name) => (
          <Chip key={name} label={name} size="sm" dashed dim={0.55} />
        ))}
      </View>
    </StepScreen>
  );
}

const useStyles = makeStyles((colors) => ({
  card: { minHeight: 84, flexDirection: 'row', alignItems: 'center', gap: 16, paddingHorizontal: 18, paddingVertical: 14, marginBottom: 12 },
  name: { fontFamily: fonts.extrabold, fontSize: 18, color: colors.text },
  positions: { fontFamily: fonts.regular, fontSize: 12, color: colors.textHint, paddingTop: 3 },
  soonHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 14, paddingBottom: 12 },
  soonWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
}));
