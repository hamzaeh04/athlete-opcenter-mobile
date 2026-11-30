import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import type { RootStackParamList } from '../../navigation/types';
import { colors, fonts } from '../../theme';
import { OutlineButton, PrimaryButton } from '../../components/ui';
import { IconSquare } from '../../components/app';
import { Badge, Radio } from '../../components/onboarding';
import { findExercise, SWAP_OPTIONS, useWorkout } from '../../state/workout';
import { CloseSm, Info, PlayGold, PlayWhite } from '../../assets/icons';

type Props = NativeStackScreenProps<RootStackParamList, 'SwapExercise'>;

export default function SwapExerciseSheet({ navigation, route }: Props) {
  const { state, swap } = useWorkout();
  const insets = useSafeAreaInsets();
  const exercise = findExercise(route.params.exerciseId);
  const category = exercise?.category ?? 'Hinge';
  const options = SWAP_OPTIONS[category] ?? [];
  const currentName = state.swaps[route.params.exerciseId] ?? exercise?.name ?? '';
  const [picked, setPicked] = useState(options[0]?.name);

  const confirm = () => {
    if (picked) swap(route.params.exerciseId, picked);
    navigation.goBack();
  };

  return (
    <View style={s.root}>
      <Pressable style={s.backdrop} onPress={navigation.goBack} accessibilityLabel="Dismiss" />
      <View style={[s.sheet, { paddingBottom: Math.max(insets.bottom, 20) }]}>
        <View style={s.grabber} />
        <View style={s.head}>
          <Text style={s.title}>Swap exercise</Text>
          <IconSquare icon={CloseSm} tone="surface" size={40} onPress={navigation.goBack} label="Close" />
        </View>
        <View style={s.replacing}>
          <Text style={s.replacingText}>
            Replacing <Text style={{ fontFamily: fonts.bold, color: colors.text }}>{currentName}</Text> · Category:{' '}
          </Text>
          <Badge label={category} tone="gold" />
        </View>

        {options.map((o, i) => {
          const selected = picked === o.name;
          return (
            <Pressable key={o.name} onPress={() => setPicked(o.name)} style={[s.option, i > 0 && s.divided, i === 0 && { paddingTop: 8 }]}>
              <Radio selected={selected} />
              <View style={{ flex: 1 }}>
                <Text style={[s.optName, selected && { color: colors.gold }]}>{o.name}</Text>
                <Text style={s.optNote}>{o.note}</Text>
              </View>
              <IconSquare
                icon={selected ? PlayGold : PlayWhite}
                tone={selected ? 'gold' : 'neutral'}
                size={40}
                label={`Preview ${o.name}`}
                onPress={() => navigation.navigate('FormVideo', { exerciseId: route.params.exerciseId, name: o.name })}
              />
            </Pressable>
          );
        })}

        <View style={s.note}>
          <Info width={15} height={15} />
          <Text style={s.noteText}>Swap applies to this session only.</Text>
        </View>
        <View style={{ paddingTop: 14, gap: 10 }}>
          <PrimaryButton label="Swap exercise" onPress={confirm} />
          <OutlineButton label="Cancel" onPress={navigation.goBack} />
        </View>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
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
});
