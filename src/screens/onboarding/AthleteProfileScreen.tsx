import { Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useStepBack } from './useStepBack';

import type { RootStackParamList } from '../../navigation/types';
import { fonts, radii, makeStyles, useTheme } from '../../theme';
import { FormError, PrimaryButton, TextField } from '../../components/ui';
import { SectionLabel, Segmented, StepScreen, StepTitle } from '../../components/onboarding';
import { ageFromDob, formatDobInput, Gender, Units, useOnboarding } from '../../state/onboarding';
import { useSession } from '../../state/session';
import { useSubmit } from '../../state/useSubmit';
import { dobProblem, dobToIso, formatHeightInput, formatWeightInput, HEIGHT_RANGE_IN, parseHeight, parseWeight, WEIGHT_RANGE_LB } from '../../state/units';
import { AlertTriangleSm, Calendar, ChevronDown, Ruler, Scale, ShieldGold, User } from '../../assets/icons';

type Props = NativeStackScreenProps<RootStackParamList, 'AthleteProfile'>;

const MIN_AGE = 14;
const MAX_AGE = 18;

/** Library v3 age brackets, shown as the tier the program uses. */
const tierLabel = (age: number | null) => (age == null || age < MIN_AGE || age > MAX_AGE ? '14–18' : age <= 15 ? '14–15' : age <= 17 ? '16–17' : '18');

export default function AthleteProfileScreen({ navigation }: Props) {
  const { goldGlow } = useTheme();
  const s = useStyles();
  const back = useStepBack('AthleteProfile');
  const { state, update } = useOnboarding();
  const age = ageFromDob(state.dob);
  // A bad month or day is said at once; the age limit once the date is complete.
  const dobError = dobProblem(state.dob) ?? (age != null && (age < MIN_AGE || age > MAX_AGE) ? 'AthleteOpCenter is for athletes aged 14–18.' : null);
  const imperial = state.units === 'imperial';
  const canContinue = state.name.trim().length > 0 && age != null && !dobError && !!state.height && !!state.weight;
  const session = useSession();
  const { busy, error, setError, submit } = useSubmit();

  const next = () => {
    const heightIn = parseHeight(state.height, state.units);
    const weightLb = parseWeight(state.weight, state.units);
    if (heightIn == null || heightIn < HEIGHT_RANGE_IN.min || heightIn > HEIGHT_RANGE_IN.max) {
      setError(imperial ? 'Enter your height like 5 ft 8 in (4 ft to 7 ft).' : 'Enter your height in cm (122–213).');
      return;
    }
    if (weightLb == null || weightLb < WEIGHT_RANGE_LB.min || weightLb > WEIGHT_RANGE_LB.max) {
      setError(imperial ? 'Enter your weight in lb (70–300).' : 'Enter your weight in kg (32–136).');
      return;
    }
    submit(async () => {
      await session.updateProfile({
        name: state.name.trim(),
        dateOfBirth: dobToIso(state.dob)!,
        gender: state.gender,
        heightIn,
        weightLb,
        units: state.units,
        timezone: state.timezone,
      });
      navigation.navigate('TrainingGoal');
    });
  };

  return (
    <StepScreen
      step={5}
      onBack={back}
      footer={
        <>
          <FormError message={error} />
          <PrimaryButton label={busy ? 'Saving…' : 'Continue'} loading={busy} disabled={!canContinue || busy} onPress={next} />
        </>
      }
    >
      <StepTitle title="About you" gap={16} />

      <TextField
        label="Name"
        icon={User}
        placeholder="Full name"
        value={state.name}
        onChangeText={(name) => update({ name })}
        autoComplete="name"
        textContentType="name"
        gap={16}
      />
      <TextField
        label="Date of birth"
        icon={Calendar}
        placeholder="MM / DD / YYYY"
        value={state.dob}
        onChangeText={(v) => update({ dob: formatDobInput(v) })}
        keyboardType="number-pad"
        maxLength={14}
        trailing={<ChevronDown width={18} height={18} />}
        gap={8}
      />
      <View style={s.errorRow}>
        {dobError ? (
          <>
            <AlertTriangleSm width={13} height={13} />
            <Text style={[s.errorText, { flexShrink: 1 }]}>{dobError}</Text>
          </>
        ) : null}
      </View>

      <SectionLabel style={{ paddingBottom: 8 }}>Gender</SectionLabel>
      <Segmented<Gender>
        options={[
          { value: 'male', label: 'Male' },
          { value: 'female', label: 'Female' },
        ]}
        value={state.gender}
        onChange={(gender) => update({ gender })}
        style={{ marginBottom: 16 }}
      />

      <View style={{ flexDirection: 'row', gap: 12 }}>
        <View style={{ flex: 1 }}>
          <TextField
            label="Height"
            icon={Ruler}
            placeholder={imperial ? '5 ft 8 in' : '173 cm'}
            value={state.height}
            onChangeText={(height) => update({ height: formatHeightInput(height, state.height, state.units) })}
            keyboardType="number-pad"
            gap={14}
          />
        </View>
        <View style={{ flex: 1 }}>
          <TextField
            label="Weight"
            icon={Scale}
            placeholder={imperial ? '150 lb' : '68 kg'}
            value={state.weight}
            onChangeText={(weight) => update({ weight: formatWeightInput(weight, state.weight, state.units) })}
            keyboardType="decimal-pad"
            gap={14}
          />
        </View>
      </View>

      <View style={s.unitsRow}>
        <Text style={s.unitsLabel}>Units</Text>
        <Segmented<Units>
          compact
          options={[
            { value: 'imperial', label: 'ft / lb' },
            { value: 'metric', label: 'cm / kg' },
          ]}
          value={state.units}
          onChange={(units) => update({ units, height: '', weight: '' })}
          style={{ width: 190 }}
        />
      </View>

      <LinearGradient
        colors={goldGlow.colors}
        locations={[0.037, 0.593, 0.963]}
        start={{ x: 0.44, y: 0 }}
        end={{ x: 0.56, y: 1 }}
        style={s.tier}
      >
        <ShieldGold width={20} height={20} />
        <Text style={s.tierLabel}>Age tier (auto from DOB)</Text>
        <Text style={s.tierValue}>{tierLabel(age)}</Text>
      </LinearGradient>
    </StepScreen>
  );
}

const useStyles = makeStyles((colors) => ({
  errorRow: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 15, marginBottom: 16 },
  errorText: { fontFamily: fonts.regular, fontSize: 12, color: colors.dangerText },
  unitsRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingBottom: 16 },
  unitsLabel: { fontFamily: fonts.regular, fontSize: 14, color: colors.textMuted },
  tier: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.goldBorder,
  },
  tierLabel: { flex: 1, fontFamily: fonts.regular, fontSize: 14, color: colors.textSoft },
  tierValue: { fontFamily: fonts.black, fontSize: 17, color: colors.gold },
}));
