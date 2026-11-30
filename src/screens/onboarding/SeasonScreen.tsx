import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import type { RootStackParamList } from '../../navigation/types';
import { colors, fonts, radii } from '../../theme';
import { PrimaryButton } from '../../components/ui';
import { IconTile, Radio, SelectCard, StepScreen, StepTitle, onboardingStyles } from '../../components/onboarding';
import { GOAL_LABEL, Season, SPORTS, useOnboarding } from '../../state/onboarding';
import type { IconComponent } from '../../assets/icons';
import { ArrowRightDark, BoltGold, SeasonIn, SeasonOff, UserGold } from '../../assets/icons';

type Props = NativeStackScreenProps<RootStackParamList, 'Season'>;

const OPTIONS: { id: Season; title: string; body: string; icon: IconComponent }[] = [
  { id: 'in', title: 'In-season', body: 'Games and practices on your schedule now.', icon: SeasonIn },
  { id: 'off', title: 'Off-season', body: 'Building strength and power between seasons.', icon: SeasonOff },
];

export default function SeasonScreen({ navigation }: Props) {
  const { state, update } = useOnboarding();
  const gender = state.gender === 'female' ? 'Female' : 'Male';

  return (
    <StepScreen
      step={7}
      onBack={navigation.goBack}
      footer={
        <PrimaryButton
          label="Build my program"
          trailingIcon={ArrowRightDark}
          onPress={() => navigation.reset({ index: 0, routes: [{ name: 'ProgramBuild' }] })}
        />
      }
    >
      <StepTitle title="Where are you in your season?" />

      {OPTIONS.map(({ id, title, body, icon: Icon }) => {
        const selected = state.season === id;
        return (
          <SelectCard key={id} selected={selected} onPress={() => update({ season: id })} style={s.option}>
            <IconTile size={48} radius={14}>
              <Icon width={24} height={24} />
            </IconTile>
            <View style={{ flex: 1 }}>
              <Text style={[s.optTitle, selected && { color: colors.gold }]}>{title}</Text>
              <Text style={s.optBody}>{body}</Text>
            </View>
            <Radio selected={selected} />
          </SelectCard>
        );
      })}

      <View style={s.summary}>
        <View style={s.summaryHead}>
          <Text style={onboardingStyles.eyebrow}>Summary before build</Text>
          <Pressable onPress={() => navigation.navigate('SportSelect')} hitSlop={8}>
            <Text style={s.edit}>Edit answers</Text>
          </Pressable>
        </View>
        <View style={{ paddingTop: 8 }}>
          {state.sports.map((id) => (
            <SummaryRow key={id} icon={SPORTS[id].iconSummary} text={`${SPORTS[id].name} · ${state.positions[id] ?? '—'}`} />
          ))}
          <SummaryRow icon={UserGold} text={`${gender} · Age tier 14–18`} />
          <SummaryRow icon={BoltGold} text={`Goal: ${GOAL_LABEL[state.goal]}`} />
        </View>
      </View>
    </StepScreen>
  );
}

function SummaryRow({ icon: Icon, text }: { icon: IconComponent; text: string }) {
  return (
    <View style={s.row}>
      <Icon width={18} height={18} />
      <Text style={s.rowText}>{text}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  option: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 18, marginBottom: 12 },
  optTitle: { fontFamily: fonts.extrabold, fontSize: 18, color: colors.text },
  optBody: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 18, color: colors.textCaption, paddingTop: 3 },
  summary: {
    marginTop: 8,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.divider,
    borderRadius: radii.card,
    paddingHorizontal: 18,
    paddingVertical: 16,
  },
  summaryHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  edit: { fontFamily: fonts.bold, fontSize: 14, color: colors.gold },
  row: { height: 30, flexDirection: 'row', alignItems: 'center', gap: 10 },
  rowText: { fontFamily: fonts.regular, fontSize: 15, color: colors.text },
});
