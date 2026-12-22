import { useState } from 'react';
import { Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import type { RootStackParamList } from '../../navigation/types';
import { fonts, makeStyles } from '../../theme';
import { FormError, OutlineButton, PrimaryButton, TextField } from '../../components/ui';
import { AppScreen } from '../../components/app';
import { Chip, IconTile, SectionLabel } from '../../components/onboarding';
import { Goal, GOAL_LABEL, SPORTS, SportId, useOnboarding } from '../../state/onboarding';
import { Scale, User } from '../../assets/icons';
import { useSession } from '../../state/session';
import { useSubmit } from '../../state/useSubmit';
import { formatWeightInput, parseWeight, WEIGHT_RANGE_LB } from '../../state/units';

type Props = NativeStackScreenProps<RootStackParamList, 'EditProfile'>;

export default function EditProfileScreen({ navigation }: Props) {
  const s = useStyles();
  const { state } = useOnboarding();
  const session = useSession();
  const { busy, error, setError, submit } = useSubmit();
  const [draft, setDraft] = useState({
    name: state.name,
    weight: state.weight,
    goal: state.goal,
  });

  // One sport at a time; it's changed on its own screen (sport, then position), not saved from here.
  const sport = (session.me?.profile?.activeSport ?? state.sports[0]) as SportId | undefined;
  const SportIcon = sport ? SPORTS[sport].icon : null;

  const save = () => {
    const weightLb = parseWeight(draft.weight, state.units);
    if (weightLb == null || weightLb < WEIGHT_RANGE_LB.min || weightLb > WEIGHT_RANGE_LB.max) {
      setError(state.units === 'imperial' ? 'Enter your weight in lb (70–300).' : 'Enter your weight in kg (32–136).');
      return;
    }
    // A goal change flags the program for a rebuild (the API decides).
    submit(async () => {
      await session.updateProfile({
        name: draft.name.trim(),
        weightLb,
        goal: draft.goal,
      });
      navigation.goBack();
    });
  };

  return (
    <AppScreen
      title="Edit profile"
      onBack={navigation.goBack}
      bodyStyle={{ paddingHorizontal: 24, paddingTop: 14 }}
      footer={
        <>
          <FormError message={error} />
          <PrimaryButton label={busy ? 'Saving…' : 'Save changes'} loading={busy} disabled={!draft.name.trim() || busy} onPress={save} />
        </>
      }
    >
      <TextField label="Name" icon={User} value={draft.name} onChangeText={(name) => setDraft((d) => ({ ...d, name }))} gap={10} />

      <SectionLabel style={s.label}>Sport</SectionLabel>
      <View style={s.sportCard}>
        <View style={s.sportRow}>
          {SportIcon ? (
            <IconTile size={44} radius={12}>
              <SportIcon width={26} height={26} />
            </IconTile>
          ) : null}
          <View style={{ flex: 1 }}>
            <Text style={s.sportName}>{sport ? SPORTS[sport].name : 'No sport yet'}</Text>
            <Text style={s.sportPosition}>{sport && state.positions[sport] ? state.positions[sport] : 'Pick your position'}</Text>
          </View>
        </View>
        <OutlineButton label="Change sport" tone="gold" height={46} onPress={() => navigation.navigate('ChangeSport')} />
        <Text style={s.sportNote}>Changing sport rebuilds your program. Your weight, goal, logs and PRs are kept.</Text>
      </View>

      <View style={{ paddingTop: 10 }}>
        <TextField
          label="Weight"
          icon={Scale}
          value={draft.weight}
          onChangeText={(weight) => setDraft((d) => ({ ...d, weight: formatWeightInput(weight, d.weight, state.units) }))}
          placeholder={state.units === 'imperial' ? '150 lb' : '68 kg'}
          keyboardType="decimal-pad"
          gap={10}
        />
      </View>

      <SectionLabel style={s.label}>Training goal</SectionLabel>
      <View style={s.wrap}>
        {(Object.keys(GOAL_LABEL) as Goal[]).map((g) => (
          <Chip key={g} size="sm" label={GOAL_LABEL[g]} selected={draft.goal === g} onPress={() => setDraft((d) => ({ ...d, goal: g }))} />
        ))}
      </View>

    </AppScreen>
  );
}

const useStyles = makeStyles((colors) => ({
  label: { paddingTop: 10, paddingBottom: 8 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingBottom: 10 },
  sportCard: {
    gap: 12,
    padding: 14,
    marginBottom: 6,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.goldBorder,
    backgroundColor: colors.surface,
  },
  sportRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  sportName: { fontFamily: fonts.extrabold, fontSize: 17, color: colors.text },
  sportPosition: { fontFamily: fonts.regular, fontSize: 13, color: colors.textMuted, paddingTop: 2 },
  sportNote: { fontFamily: fonts.regular, fontSize: 12, lineHeight: 17, color: colors.textHint },
}));
