import { StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import type { RootStackParamList } from '../../navigation/types';
import { colors, fonts } from '../../theme';
import { PrimaryButton } from '../../components/ui';
import { Badge, Chip, GoldCheck, IconTile, SectionLabel, SelectCard, StepScreen, StepTitle } from '../../components/onboarding';
import { COMING_SOON, SPORTS, SPORT_ORDER, SportId, useOnboarding } from '../../state/onboarding';

type Props = NativeStackScreenProps<RootStackParamList, 'SportSelect'>;

export default function SportSelectScreen({ navigation }: Props) {
  const { state, update } = useOnboarding();

  const toggle = (id: SportId) => {
    const on = state.sports.includes(id);
    const sports = on ? state.sports.filter((s) => s !== id) : [...state.sports, id];
    const positions = { ...state.positions };
    if (on) delete positions[id];
    update({ sports, positions });
  };

  return (
    <StepScreen
      step={3}
      onBack={navigation.goBack}
      footer={
        <PrimaryButton label="Continue" disabled={state.sports.length === 0} onPress={() => navigation.navigate('PositionSelect')} />
      }
    >
      <StepTitle title="What sports do you play?" subtitle="Select all that apply." />

      {SPORT_ORDER.map((id) => {
        const sport = SPORTS[id];
        const selected = state.sports.includes(id);
        const Icon = sport.icon;
        return (
          <SelectCard key={id} selected={selected} onPress={() => toggle(id)} style={s.card}>
            <IconTile size={52} radius={14}>
              <Icon width={30} height={30} />
            </IconTile>
            <View style={{ flex: 1 }}>
              <Text style={[s.name, selected && { color: colors.gold }]}>{sport.name}</Text>
              <Text style={s.positions}>{sport.positions.join(', ')}</Text>
            </View>
            <GoldCheck checked={selected} />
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

const s = StyleSheet.create({
  card: { minHeight: 84, flexDirection: 'row', alignItems: 'center', gap: 16, paddingHorizontal: 18, paddingVertical: 14, marginBottom: 12 },
  name: { fontFamily: fonts.extrabold, fontSize: 18, color: colors.text },
  positions: { fontFamily: fonts.regular, fontSize: 12, color: colors.textHint, paddingTop: 3 },
  soonHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 14, paddingBottom: 12 },
  soonWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
