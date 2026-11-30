import { StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import type { RootStackParamList } from '../../navigation/types';
import { colors, fonts, radii } from '../../theme';
import { PrimaryButton } from '../../components/ui';
import { Badge, Chip, StepScreen, StepTitle } from '../../components/onboarding';
import { SPORTS, useOnboarding } from '../../state/onboarding';

type Props = NativeStackScreenProps<RootStackParamList, 'PositionSelect'>;

export default function PositionSelectScreen({ navigation }: Props) {
  const { state, update } = useOnboarding();
  const allPicked = state.sports.length > 0 && state.sports.every((id) => state.positions[id]);

  return (
    <StepScreen
      step={4}
      onBack={navigation.goBack}
      footer={<PrimaryButton label="Continue" disabled={!allPicked} onPress={() => navigation.navigate('AthleteProfile')} />}
    >
      <StepTitle title="What position do you play?" subtitle="One position per sport. This tailors your exercises and drills." />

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

const s = StyleSheet.create({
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
});
