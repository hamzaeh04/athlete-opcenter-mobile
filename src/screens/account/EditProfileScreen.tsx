import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import type { RootStackParamList } from '../../navigation/types';
import { colors, fonts } from '../../theme';
import { PrimaryButton, TextField } from '../../components/ui';
import { AppScreen } from '../../components/app';
import { Chip, SectionLabel } from '../../components/onboarding';
import { COMING_SOON, Goal, GOAL_LABEL, SPORT_ORDER, SPORTS, SportId, useOnboarding } from '../../state/onboarding';
import { RefreshOrange, Scale, User } from '../../assets/icons';

type Props = NativeStackScreenProps<RootStackParamList, 'EditProfile'>;

export default function EditProfileScreen({ navigation }: Props) {
  const { state, update } = useOnboarding();
  const [draft, setDraft] = useState({
    name: state.name,
    sports: state.sports,
    positions: state.positions,
    weight: state.weight,
    goal: state.goal,
  });

  const toggleSport = (id: SportId) =>
    setDraft((d) => {
      const on = d.sports.includes(id);
      const positions = { ...d.positions };
      if (on) delete positions[id];
      return { ...d, sports: on ? d.sports.filter((s) => s !== id) : [...d.sports, id], positions };
    });

  const save = () => {
    update(draft);
    navigation.goBack();
  };

  return (
    <AppScreen
      title="Edit profile"
      onBack={navigation.goBack}
      bodyStyle={{ paddingHorizontal: 24, paddingTop: 14 }}
      footer={<PrimaryButton label="Save changes" disabled={draft.sports.length === 0 || !draft.name.trim()} onPress={save} />}
    >
      <TextField label="Name" icon={User} value={draft.name} onChangeText={(name) => setDraft((d) => ({ ...d, name }))} gap={10} />

      <SectionLabel style={s.label}>Sports</SectionLabel>
      <View style={s.wrap}>
        {SPORT_ORDER.map((id) => (
          <Chip key={id} size="sm" label={SPORTS[id].name} selected={draft.sports.includes(id)} onPress={() => toggleSport(id)} />
        ))}
        <Chip size="sm" label={`Coming soon ×${COMING_SOON.length}`} dashed dim={0.55} />
      </View>

      {draft.sports.map((id) => (
        <View key={id}>
          <SectionLabel style={s.label}>{`${SPORTS[id].name} position`}</SectionLabel>
          <View style={s.wrap}>
            {SPORTS[id].positions.map((p) => (
              <Chip
                key={p}
                size="sm"
                label={p}
                selected={draft.positions[id] === p}
                onPress={() => setDraft((d) => ({ ...d, positions: { ...d.positions, [id]: p } }))}
              />
            ))}
          </View>
        </View>
      ))}

      <View style={{ paddingTop: 10 }}>
        <TextField
          label="Weight"
          icon={Scale}
          value={draft.weight}
          onChangeText={(weight) => setDraft((d) => ({ ...d, weight }))}
          placeholder={state.units === 'imperial' ? '150 lb' : '68 kg'}
          gap={10}
        />
      </View>

      <SectionLabel style={s.label}>Training goal</SectionLabel>
      <View style={s.wrap}>
        {(Object.keys(GOAL_LABEL) as Goal[]).map((g) => (
          <Chip key={g} size="sm" label={GOAL_LABEL[g]} selected={draft.goal === g} onPress={() => setDraft((d) => ({ ...d, goal: g }))} />
        ))}
      </View>

      <View style={s.warn}>
        <RefreshOrange width={18} height={18} />
        <View style={{ flex: 1 }}>
          <Text style={s.warnTitle}>Changing sport or position rebuilds your program.</Text>
          <Text style={s.warnBody}>Your logs and PRs are kept.</Text>
        </View>
      </View>
    </AppScreen>
  );
}

const s = StyleSheet.create({
  label: { paddingTop: 10, paddingBottom: 8 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingBottom: 10 },
  warn: {
    marginTop: 4,
    flexDirection: 'row',
    gap: 12,
    padding: 14,
    borderRadius: 14,
    backgroundColor: 'rgba(240,140,46,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(240,140,46,0.35)',
  },
  warnTitle: { fontFamily: fonts.extrabold, fontSize: 14, color: colors.text },
  warnBody: { fontFamily: fonts.regular, fontSize: 13, color: colors.textWarm, paddingTop: 3 },
});
