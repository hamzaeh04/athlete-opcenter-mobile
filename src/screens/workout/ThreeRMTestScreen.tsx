import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import type { RootStackParamList } from '../../navigation/types';
import { fonts, makeStyles, useTheme } from '../../theme';
import { PrimaryButton } from '../../components/ui';
import { AppScreen, Card, IconSquare } from '../../components/app';
import { THREE_RM_LIFTS, useWorkout } from '../../state/workout';
import { DumbbellInput, PlayGold, WarningOrange } from '../../assets/icons';

type Props = NativeStackScreenProps<RootStackParamList, 'ThreeRMTest'>;

// Maps the 3RM lifts to the exercise used for the form video.
const VIDEO_EXERCISE: Record<string, string> = { 'Trap Bar Deadlift': 's1' };

export default function ThreeRMTestScreen({ navigation }: Props) {
  const { colors } = useTheme();
  const s = useStyles();
  const { state, recordMaxes } = useWorkout();
  const [values, setValues] = useState<Record<string, string>>({});

  const save = () => {
    const parsed: Record<string, number> = {};
    for (const [lift, v] of Object.entries(values)) if (Number(v) > 0) parsed[lift] = Number(v);
    const prs = recordMaxes(parsed);
    navigation.replace('WorkoutComplete', { minutes: 0, sets: Object.keys(parsed).length * 3, volume: 0, prs, title: '3RM Test' });
  };

  return (
    <AppScreen
      title="3RM Test"
      onBack={navigation.goBack}
      bodyStyle={{ paddingHorizontal: 24, paddingTop: 20 }}
      footer={
        <>
          <PrimaryButton label="Save results" onPress={save} />
          <Pressable onPress={() => navigation.navigate('Main')} style={s.later} hitSlop={6}>
            <Text style={s.laterText}>Remind me later</Text>
          </Pressable>
        </>
      }
    >
      <Text style={s.h1}>Test your 3-rep max</Text>
      <Text style={s.lead}>Find the heaviest weight you can lift for 3 clean reps. Tested every 2 months.</Text>

      <View style={s.warn}>
        <WarningOrange width={18} height={18} />
        <Text style={s.warnText}>
          Warm up fully and use a spotter on pressing lifts. <Text style={{ color: colors.warningNote }}>[Client safety / warm-up copy]</Text>
        </Text>
      </View>

      {THREE_RM_LIFTS.map((lift) => {
        const pr = state.prs.find((p) => p.lift === lift);
        const hasRecord = pr && pr.date;
        return (
          <Card key={lift} style={s.card}>
            <View style={s.head}>
              <View style={{ flex: 1 }}>
                <Text style={s.lift}>{lift}</Text>
                <Text style={s.last}>
                  Last 3RM:{' '}
                  {hasRecord ? (
                    <>
                      <Text style={{ fontFamily: fonts.bold, color: colors.text }}>{pr.value} lb</Text> · {pr.date}
                    </>
                  ) : (
                    'none yet'
                  )}
                </Text>
              </View>
              <IconSquare
                icon={PlayGold}
                tone="gold"
                size={40}
                label={`${lift} form video`}
                onPress={() => navigation.navigate('FormVideo', { exerciseId: VIDEO_EXERCISE[lift] ?? 's1', name: VIDEO_EXERCISE[lift] ? undefined : lift })}
              />
            </View>
            <Text style={s.label}>Weight for 3 reps (lb)</Text>
            <View style={s.input}>
              <DumbbellInput width={17} height={17} />
              <TextInput
                value={values[lift] ?? ''}
                onChangeText={(v) => setValues((cur) => ({ ...cur, [lift]: v.replace(/[^\d.]/g, '') }))}
                placeholder="Enter weight"
                placeholderTextColor={colors.textDim}
                keyboardType="decimal-pad"
                selectionColor={colors.gold}
                style={s.inputText}
              />
            </View>
          </Card>
        );
      })}
    </AppScreen>
  );
}

const useStyles = makeStyles((colors) => ({
  h1: { fontFamily: fonts.extrabold, fontSize: 30, lineHeight: 36, letterSpacing: -0.6, color: colors.text },
  lead: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 22, color: colors.textMuted, paddingTop: 8, paddingBottom: 14 },
  warn: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 14,
    backgroundColor: 'rgba(240,140,46,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(240,140,46,0.35)',
    marginBottom: 14,
  },
  warnText: { flex: 1, fontFamily: fonts.regular, fontSize: 13, lineHeight: 18, color: colors.warningText },
  card: { paddingHorizontal: 16, paddingVertical: 14, marginBottom: 12 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  lift: { fontFamily: fonts.extrabold, fontSize: 17, color: colors.text },
  last: { fontFamily: fonts.regular, fontSize: 13, color: colors.textCaption, paddingTop: 3 },
  label: { fontFamily: fonts.semibold, fontSize: 12, color: colors.textMuted, paddingTop: 12 },
  input: {
    marginTop: 6,
    height: 48,
    borderRadius: 14,
    backgroundColor: colors.input,
    borderWidth: 1,
    borderColor: colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
  },
  inputText: { flex: 1, height: '100%', fontFamily: fonts.regular, fontSize: 16, color: colors.text, padding: 0 },
  later: { alignItems: 'center', paddingTop: 12 },
  laterText: { fontFamily: fonts.bold, fontSize: 15, color: colors.textMuted },
}));

