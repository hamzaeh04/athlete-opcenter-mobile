import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import type { RootStackParamList } from '../../navigation/types';
import type { SwapOption } from '../../api/workoutTypes';
import { api } from '../../api/endpoints';
import { fonts, makeStyles, useTheme } from '../../theme';
import { SlideUp } from '../../components/SlideUp';
import { FormError, OutlineButton, PrimaryButton } from '../../components/ui';
import { IconSquare } from '../../components/app';
import { Radio } from '../../components/onboarding';
import { errorMessage } from '../../state/session';
import { useTraining } from '../../state/training';
import { CloseSm, Info, PlayGold, PlayWhite } from '../../assets/icons';

type Props = NativeStackScreenProps<RootStackParamList, 'SwapExercise'>;

/** How many options a "Show more" tap adds. */
const PAGE = 5;

/**
 * Alternatives that train the same target muscle, for this athlete's sport,
 * gender and age: 5 at first, more on request. A ★ lift in its 3RM week has
 * exactly one (the server decides by date).
 */
export default function SwapExerciseSheet({ navigation, route }: Props) {
  const { colors } = useTheme();
  const s = useStyles();
  const { date, itemKey, exerciseId } = route.params;
  const training = useTraining();
  const insets = useSafeAreaInsets();
  const session = training.days[date]?.session;
  const item = session?.plan.sections.flatMap((sec) => sec.items).find((i) => i.key === itemKey);
  const swapped = session?.items[itemKey]?.swappedTo;
  const currentName = swapped?.name ?? item?.name ?? '';
  const environment = session?.environment ?? 'full';
  const [options, setOptions] = useState<SwapOption[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const [limit, setLimit] = useState(PAGE);

  useEffect(() => {
    let active = true;
    // One more than shown: tells whether "Show more" has anything to show.
    api
      .swaps(exerciseId, environment, date, limit + 1)
      .then((list) => {
        if (!active) return;
        setOptions(list);
        setPicked((current) => current ?? list.find((o) => o.exerciseId !== swapped?.exerciseId)?.exerciseId ?? null);
      })
      .catch((e) => active && setError(errorMessage(e)));
    return () => {
      active = false;
    };
  }, [exerciseId, environment, date, limit, swapped?.exerciseId]);
  const shown = options?.slice(0, limit);
  const more = (options?.length ?? 0) > limit;

  const confirm = () => {
    const option = options?.find((o) => o.exerciseId === picked);
    if (option) training.dispatch(date, { type: 'item.swap', itemKey, exerciseId: option.exerciseId }, {
        // Filled in right away: its last weight, else the engine's starting weight.
        swap: { name: option.name, kind: option.kind, startingWeight: option.lastWeight ?? option.startingWeight ?? null },
      });
    navigation.goBack();
  };

  const undo = () => {
    training.dispatch(date, { type: 'item.swap', itemKey, exerciseId: null });
    navigation.goBack();
  };

  return (
    <View style={s.root}>
      <Pressable style={s.backdrop} onPress={navigation.goBack} accessibilityLabel="Dismiss" />
      <SlideUp onDismiss={navigation.goBack} style={[s.sheet, { paddingBottom: Math.max(insets.bottom, 20) }]}>
        <View style={s.grabber} />
        <View style={s.head}>
          <Text style={s.title}>Swap exercise</Text>
          <IconSquare icon={CloseSm} tone="surface" size={40} onPress={navigation.goBack} label="Close" />
        </View>
        <View style={s.replacing}>
          <Text style={s.replacingText}>
            Replacing <Text style={{ fontFamily: fonts.bold, color: colors.text }}>{currentName}</Text> with an exercise for the same muscle.
          </Text>
        </View>

        {!options && !error ? <ActivityIndicator color={colors.gold} style={{ marginVertical: 30 }} /> : null}
        {error ? <FormError message={training.online ? error : 'Swaps need a connection. Try again when you’re online.'} style={{ paddingTop: 16 }} /> : null}
        {options?.length === 0 ? <Text style={[s.optNote, { paddingVertical: 20 }]}>No alternatives for your sport and age.</Text> : null}

        <ScrollView style={{ maxHeight: 340 }} bounces={false}>
        {shown?.map((o, i) => {
          const selected = picked === o.exerciseId;
          return (
            <Pressable key={o.exerciseId} onPress={() => setPicked(o.exerciseId)} style={[s.option, i > 0 && s.divided, i === 0 && { paddingTop: 8 }]}>
              <Radio selected={selected} />
              <View style={{ flex: 1 }}>
                <Text style={[s.optName, selected && { color: colors.gold }]}>{o.name}</Text>
                <Text style={s.optNote}>
                  {o.equipment} · {o.lastWeight ? `last: ${o.lastWeight} lb` : 'no history'}
                </Text>
              </View>
              <IconSquare
                icon={selected ? PlayGold : PlayWhite}
                tone={selected ? 'gold' : 'neutral'}
                size={40}
                label={`Preview ${o.name}`}
                onPress={() => navigation.navigate('FormVideo', { exerciseId: o.exerciseId, name: o.name })}
              />
            </Pressable>
          );
        })}
        {more ? (
          <Pressable onPress={() => setLimit((n) => n + PAGE)} hitSlop={8} style={({ pressed }) => [s.more, pressed && { opacity: 0.6 }]}>
            <Text style={s.moreText}>Show more</Text>
          </Pressable>
        ) : null}
        </ScrollView>

        <View style={s.note}>
          <Info width={15} height={15} />
          <Text style={s.noteText}>Swap applies to this session only. The new exercise keeps its own weight history.</Text>
        </View>
        <View style={{ paddingTop: 14, gap: 10 }}>
          <PrimaryButton label="Swap exercise" disabled={!picked} onPress={confirm} />
          {swapped ? <OutlineButton label={`Back to ${item?.name ?? 'original'}`} onPress={undo} /> : <OutlineButton label="Cancel" onPress={navigation.goBack} />}
        </View>
      </SlideUp>
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  root: { flex: 1, justifyContent: 'flex-end' },
  backdrop: { position: 'absolute', inset: 0, backgroundColor: 'rgba(0,0,0,0.62)' },
  sheet: {
    backgroundColor: colors.sheet,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingTop: 10,
    paddingHorizontal: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -20 },
    shadowOpacity: 0.6,
    shadowRadius: 30,
  },
  grabber: { alignSelf: 'center', width: 40, height: 5, borderRadius: 3, backgroundColor: colors.borderStrong },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 16 },
  title: { fontFamily: fonts.extrabold, fontSize: 24, color: colors.text },
  replacing: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', paddingTop: 10 },
  replacingText: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, color: colors.textMuted },
  option: { minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: 14 },
  divided: { borderTopWidth: 1, borderTopColor: colors.divider },
  optName: { fontFamily: fonts.bold, fontSize: 16, color: colors.text },
  optNote: { fontFamily: fonts.regular, fontSize: 13, color: colors.textHint, paddingTop: 2 },
  note: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingTop: 12 },
  noteText: { fontFamily: fonts.regular, fontSize: 13, color: colors.textCaption },
  more: { alignSelf: 'flex-start', paddingVertical: 12 },
  moreText: { fontFamily: fonts.bold, fontSize: 14, color: colors.gold },
}));
