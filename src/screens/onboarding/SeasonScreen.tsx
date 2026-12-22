import { Pressable, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useStepBack } from './useStepBack';

import type { RootStackParamList } from '../../navigation/types';
import { fonts, radii, makeStyles, useTheme } from '../../theme';
import { FormError, PrimaryButton } from '../../components/ui';
import { PickerField } from '../../components/fields';
import { Chip, IconTile, Radio, SectionLabel, SelectCard, StepScreen, StepTitle, useOnboardingStyles } from '../../components/onboarding';
import { ageFromDob, GOAL_LABEL, Season, SEASON_LABEL, SPORTS, useOnboarding, type Weekday } from '../../state/onboarding';
import { useSession } from '../../state/session';
import { useSubmit } from '../../state/useSubmit';
import { dateToIso, isoToDate } from '../../state/units';
import { ApiError } from '../../api/client';
import type { IconComponent } from '../../assets/icons';
import { ArrowRightDark, BoltGold, Calendar, SeasonIn, SeasonOff, UserGold } from '../../assets/icons';

type Props = NativeStackScreenProps<RootStackParamList, 'Season'>;

/** Library v3 "In-Season Logic": the phase sets training days, volume and intensity. */
const OPTIONS: { id: Season; body: string; icon: IconComponent }[] = [
  { id: 'off_season', body: 'Building strength and power between seasons. 5 days a week.', icon: SeasonOff },
  { id: 'pre_season', body: 'Season starts within a few weeks. Ramping down to 4 days.', icon: Calendar },
  { id: 'in_season', body: 'Games and practices now. 3 days a week around your games.', icon: SeasonIn },
];

const WEEKDAYS: { id: Weekday; label: string }[] = [
  { id: 'monday', label: 'Mon' },
  { id: 'tuesday', label: 'Tue' },
  { id: 'wednesday', label: 'Wed' },
  { id: 'thursday', label: 'Thu' },
  { id: 'friday', label: 'Fri' },
  { id: 'saturday', label: 'Sat' },
  { id: 'sunday', label: 'Sun' },
];

const MAX_GAME_DAYS = 3;

const addDays = (d: Date, days: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + days);
const formatDate = (d: Date) => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

export default function SeasonScreen({ navigation }: Props) {
  const { colors } = useTheme();
  const onboardingStyles = useOnboardingStyles();
  const s = useStyles();
  const back = useStepBack('Season');
  const { state, update } = useOnboarding();
  const session = useSession();
  const { busy, error, setError, submit } = useSubmit();
  const gender = state.gender === 'female' ? 'Female' : 'Male';
  const age = ageFromDob(state.dob);
  const tier = age == null ? '14–18' : age <= 15 ? '14–15' : age <= 17 ? '16–17' : '18';

  const today = new Date();
  // Sensible starting points the athlete adjusts: an upcoming start for pre-season,
  // a start this month and an end three months on for in-season.
  const start = state.seasonStart ? isoToDate(state.seasonStart) : state.season === 'pre_season' ? addDays(today, 21) : new Date(today.getFullYear(), today.getMonth(), 1);
  const end = state.seasonEnd ? isoToDate(state.seasonEnd) : addDays(start, 120);
  const needsStart = state.season !== 'off_season';
  const needsEnd = state.season === 'in_season';

  const pickPhase = (season: Season) => update({ season, seasonStart: null, seasonEnd: null });

  const toggleDay = (day: Weekday) => {
    const on = state.gameDays.includes(day);
    if (!on && state.gameDays.length >= MAX_GAME_DAYS) return;
    update({ gameDays: on ? state.gameDays.filter((d) => d !== day) : [...state.gameDays, day] });
  };

  const build = () => {
    if (needsEnd && end <= start) {
      setError('The season must end after it starts.');
      return;
    }
    submit(async () => {
      await session.updateProfile({
        trainingPhase: state.season,
        seasonStart: needsStart ? dateToIso(start) : null,
        seasonEnd: needsEnd ? dateToIso(end) : null,
        gameDays: needsEnd ? state.gameDays : [],
      });
      try {
        const steps = await session.completeOnboarding();
        navigation.reset({ index: 0, routes: [{ name: 'ProgramBuild', params: { steps } }] });
      } catch (e) {
        // Already built (a second device, or a retry after a dropped response).
        if (e instanceof ApiError && e.errorCode === 'onboarding_complete') navigation.reset({ index: 0, routes: [{ name: 'Main' }] });
        else throw e;
      }
    });
  };

  return (
    <StepScreen
      step={7}
      onBack={back}
      footer={
        <>
          <FormError message={error} />
          <PrimaryButton label={busy ? 'Building…' : 'Build my program'} trailingIcon={ArrowRightDark} loading={busy} disabled={busy} onPress={build} />
        </>
      }
    >
      <StepTitle title="Where are you in your season?" />
      {OPTIONS.map(({ id, body, icon: Icon }) => {
        const selected = state.season === id;
        return (
          <SelectCard key={id} selected={selected} onPress={() => pickPhase(id)} style={s.option}>
            <IconTile size={48} radius={14}>
              <Icon width={24} height={24} />
            </IconTile>
            <View style={{ flex: 1 }}>
              <Text style={[s.optTitle, selected && { color: colors.gold }]}>{SEASON_LABEL[id]}</Text>
              <Text style={s.optBody}>{body}</Text>
            </View>
            <Radio selected={selected} />
          </SelectCard>
        );
      })}

      {needsStart ? (
        <View style={s.dates}>
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <PickerField
              label={state.season === 'pre_season' ? 'Season starts' : 'Season started'}
              icon={Calendar}
              mode="date"
              value={start}
              onChange={(d) => update({ seasonStart: dateToIso(d) })}
              format={formatDate}
              style={{ flex: 1 }}
            />
            {needsEnd ? (
              <PickerField
                label="Season ends"
                icon={Calendar}
                mode="date"
                value={end}
                onChange={(d) => update({ seasonEnd: dateToIso(d) })}
                format={formatDate}
                style={{ flex: 1 }}
              />
            ) : null}
          </View>
          {needsEnd ? (
            <>
              <SectionLabel style={{ paddingTop: 16, paddingBottom: 8 }}>{`Game days (up to ${MAX_GAME_DAYS})`}</SectionLabel>
              <View style={s.days}>
                {WEEKDAYS.map(({ id, label }) => (
                  <Chip key={id} size="sm" label={label} selected={state.gameDays.includes(id)} onPress={() => toggleDay(id)} />
                ))}
              </View>
              <Text style={s.hint}>No heavy legs within 48 hours of a game. Calendar games count too.</Text>
            </>
          ) : null}
        </View>
      ) : null}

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
          <SummaryRow icon={UserGold} text={`${gender} · Age tier ${tier}`} />
          <SummaryRow icon={BoltGold} text={`Goal: ${GOAL_LABEL[state.goal]}`} />
        </View>
      </View>
    </StepScreen>
  );
}

function SummaryRow({ icon: Icon, text }: { icon: IconComponent; text: string }) {
  const s = useStyles();
  return (
    <View style={s.row}>
      <Icon width={18} height={18} />
      <Text style={s.rowText}>{text}</Text>
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  option: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 18, marginBottom: 12 },
  optTitle: { fontFamily: fonts.extrabold, fontSize: 18, color: colors.text },
  optBody: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 18, color: colors.textCaption, paddingTop: 3 },
  dates: { paddingBottom: 8 },
  days: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  hint: { fontFamily: fonts.regular, fontSize: 12, color: colors.textHint, paddingTop: 10 },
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
}));
