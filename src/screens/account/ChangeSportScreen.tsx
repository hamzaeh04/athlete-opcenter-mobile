import { useState } from 'react';
import { Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import type { RootStackParamList } from '../../navigation/types';
import { fonts, makeStyles, useTheme } from '../../theme';
import { FormError, PrimaryButton } from '../../components/ui';
import { AppScreen } from '../../components/app';
import { Badge, Chip, IconTile, Radio, SectionLabel, SelectCard } from '../../components/onboarding';
import { SPORT_ORDER, SPORTS, SportId, useOnboarding } from '../../state/onboarding';
import { RefreshOrange } from '../../assets/icons';
import { useSession } from '../../state/session';
import { useSubmit } from '../../state/useSubmit';
import { animateLayout } from '../../ux/feedback';

type Props = NativeStackScreenProps<RootStackParamList, 'ChangeSport'>;

/**
 * One sport at a time: pick the new sport, then its position. Bodyweight and
 * goal are kept. The program is rebuilt for the new sport from the next workout.
 */
export default function ChangeSportScreen({ navigation }: Props) {
  const { colors } = useTheme();
  const s = useStyles();
  const { state } = useOnboarding();
  const session = useSession();
  const { busy, error, submit } = useSubmit();
  const current = (session.me?.profile?.activeSport ?? state.sports[0]) as SportId | undefined;
  const [step, setStep] = useState<'sport' | 'position'>('sport');
  const [sport, setSport] = useState<SportId | undefined>(current);
  const [position, setPosition] = useState<string | undefined>(current ? state.positions[current] : undefined);

  const pickSport = (id: SportId) => {
    setSport(id);
    // The old sport's position doesn't apply to a new sport.
    setPosition(id === current ? state.positions[id] : undefined);
  };

  const unchanged = sport === current && position === (current ? state.positions[current] : undefined) && state.sports.length === 1;

  const save = () =>
    submit(async () => {
      if (!sport || !position) return;
      // Replaces the sport (and its position); the API flags the program for a rebuild.
      await session.updateProfile({ sports: [sport], positions: { [sport]: position } });
      navigation.goBack();
    });

  const back = () => {
    if (step === 'position') {
      animateLayout();
      setStep('sport');
    } else navigation.goBack();
  };

  return (
    <AppScreen
      title="Change sport"
      onBack={back}
      bodyStyle={{ paddingHorizontal: 24, paddingTop: 14 }}
      footer={
        step === 'sport' ? (
          <PrimaryButton
            label="Continue"
            disabled={!sport}
            onPress={() => {
              animateLayout();
              setStep('position');
            }}
          />
        ) : (
          <>
            <FormError message={error} />
            <PrimaryButton
              label={busy ? 'Saving…' : sport === current ? 'Save position' : `Change to ${sport ? SPORTS[sport].name : ''}`}
              loading={busy}
              disabled={!position || unchanged || busy}
              onPress={save}
            />
          </>
        )
      }
    >
      {step === 'sport' ? (
        <>
          <Text style={s.title}>Which sport are you training for?</Text>
          <Text style={s.subtitle}>One sport at a time. Your exercises and drills follow it.</Text>
          {SPORT_ORDER.map((id) => {
            const Icon = SPORTS[id].icon;
            const selected = sport === id;
            return (
              <SelectCard key={id} selected={selected} onPress={() => pickSport(id)} style={s.card}>
                <IconTile size={48} radius={14}>
                  <Icon width={28} height={28} />
                </IconTile>
                <View style={{ flex: 1 }}>
                  <Text style={[s.name, selected && { color: colors.gold }]}>{SPORTS[id].name}</Text>
                  <Text style={s.hint}>{SPORTS[id].positions.join(', ')}</Text>
                </View>
                {id === current ? <Badge label="Current" /> : null}
                <Radio selected={selected} />
              </SelectCard>
            );
          })}
        </>
      ) : sport ? (
        <>
          <Text style={s.title}>{`Your ${SPORTS[sport].name} position`}</Text>
          <Text style={s.subtitle}>This tailors your exercises and drills.</Text>
          <SectionLabel style={{ paddingBottom: 8 }}>Position</SectionLabel>
          <View style={s.wrap}>
            {SPORTS[sport].positions.map((p) => (
              <Chip key={p} label={p} selected={position === p} onPress={() => setPosition(p)} />
            ))}
          </View>
          {sport !== current ? (
            <View style={s.warn}>
              <RefreshOrange width={18} height={18} />
              <View style={{ flex: 1 }}>
                <Text style={s.warnTitle}>{`Your program will be rebuilt for ${SPORTS[sport].name}.`}</Text>
                <Text style={s.warnBody}>
                  Your bodyweight, goal, logs and PRs are kept. A workout you’ve already started today stays as it is; the new exercises start from your next workout.
                </Text>
              </View>
            </View>
          ) : null}
        </>
      ) : null}
    </AppScreen>
  );
}

const useStyles = makeStyles((colors) => ({
  title: { fontFamily: fonts.extrabold, fontSize: 22, color: colors.text },
  subtitle: { fontFamily: fonts.regular, fontSize: 14, color: colors.textMuted, paddingTop: 6, paddingBottom: 18 },
  card: { minHeight: 76, flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 16, paddingVertical: 12, marginBottom: 12 },
  name: { fontFamily: fonts.extrabold, fontSize: 17, color: colors.text },
  hint: { fontFamily: fonts.regular, fontSize: 12, color: colors.textHint, paddingTop: 3 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingBottom: 16 },
  warn: {
    flexDirection: 'row',
    gap: 12,
    padding: 14,
    borderRadius: 14,
    backgroundColor: 'rgba(240,140,46,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(240,140,46,0.35)',
  },
  warnTitle: { fontFamily: fonts.extrabold, fontSize: 14, color: colors.text },
  warnBody: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 18, color: colors.textWarm, paddingTop: 3 },
}));
