import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import type { RootStackParamList } from '../../navigation/types';
import { colors, fonts, radii } from '../../theme';
import { PrimaryButton } from '../../components/ui';
import { IconSquare } from '../../components/app';
import { Chip } from '../../components/onboarding';
import { FieldLabel, InputField } from '../../components/fields';
import { macroLine, PRESETS, Slot, SLOTS, useNutrition } from '../../state/nutrition';
import { CloseSm, Pencil, PlusGoldXs, Search } from '../../assets/icons';

type Props = NativeStackScreenProps<RootStackParamList, 'AddFood'>;

function defaultSlot(): Slot {
  const h = new Date().getHours();
  if (h < 10) return 'breakfast';
  if (h < 13) return 'lunch';
  if (h < 16) return 'pre';
  if (h < 19) return 'post';
  return 'dinner';
}

export default function AddFoodSheet({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const { add } = useNutrition();
  const [slot, setSlot] = useState<Slot>(defaultSlot);
  const [mode, setMode] = useState<'preset' | 'custom'>('preset');
  const [query, setQuery] = useState('');
  const [custom, setCustom] = useState({ name: '', kcal: '', p: '', c: '', f: '' });

  const presets = PRESETS.filter((p) => p.name.toLowerCase().includes(query.trim().toLowerCase()));

  const addPreset = (p: (typeof PRESETS)[number]) => {
    add({ ...p, slot, source: 'preset' });
    navigation.navigate('Main', { screen: 'NutritionTab', params: { tab: 'log' } });
  };

  const addCustom = () => {
    const n = (v: string) => Number(v) || 0;
    if (!custom.name.trim()) return;
    add({ slot, name: custom.name.trim(), kcal: n(custom.kcal), p: n(custom.p), c: n(custom.c), f: n(custom.f), source: 'custom' });
    navigation.navigate('Main', { screen: 'NutritionTab', params: { tab: 'log' } });
  };

  return (
    <View style={s.root}>
      <Pressable style={s.backdrop} onPress={navigation.goBack} accessibilityLabel="Dismiss" />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={[s.sheet, { marginTop: insets.top + 24 }]}>
        <View style={s.grabber} />
        <ScrollView contentContainerStyle={{ paddingBottom: Math.max(insets.bottom, 20) }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <View style={s.head}>
            <Text style={s.title}>Add food</Text>
            <IconSquare icon={CloseSm} tone="surface" size={40} onPress={navigation.goBack} label="Close" />
          </View>

          <View style={{ paddingTop: 12 }}>
            <FieldLabel>Meal</FieldLabel>
          </View>
          <View style={s.chips}>
            {SLOTS.map((sl) => (
              <Chip key={sl.id} label={sl.label} selected={sl.id === slot} onPress={() => setSlot(sl.id)} />
            ))}
          </View>

          <View style={s.tabs}>
            {(['preset', 'custom'] as const).map((m) => {
              const on = m === mode;
              return (
                <Pressable key={m} onPress={() => setMode(m)} style={[s.tab, on && s.tabOn]}>
                  <Text style={[s.tabText, on && s.tabTextOn]}>{m === 'preset' ? 'Preset options' : 'Custom meal'}</Text>
                </Pressable>
              );
            })}
          </View>

          {mode === 'preset' ? (
            <>
              <View style={s.search}>
                <Search width={18} height={18} />
                <TextInput
                  value={query}
                  onChangeText={setQuery}
                  placeholder="Search preset foods"
                  placeholderTextColor={colors.textDim}
                  selectionColor={colors.gold}
                  style={s.searchInput}
                />
              </View>
              {presets.map((p, i) => (
                <View key={p.name} style={[s.preset, i > 0 && s.divided]}>
                  <View style={{ flex: 1 }}>
                    <Text style={s.presetName}>
                      {p.name} <Text style={s.serving}>· 1 serving</Text>
                    </Text>
                    <Text style={s.presetMacros}>
                      {p.kcal} kcal · {macroLine(p)}
                    </Text>
                  </View>
                  <Pressable style={s.addBtn} onPress={() => addPreset(p)}>
                    <PlusGoldXs width={14} height={14} />
                    <Text style={s.addText}>Add</Text>
                  </Pressable>
                </View>
              ))}
              {presets.length === 0 ? <Text style={s.empty}>No matches — try the Custom meal tab.</Text> : null}
            </>
          ) : (
            <>
              <InputField
                label="Meal name"
                icon={Pencil}
                height={52}
                value={custom.name}
                onChangeText={(name) => setCustom((c) => ({ ...c, name }))}
                placeholder="e.g. Turkey sandwich"
              />
              <View style={s.macros}>
                {(
                  [
                    ['kcal', 'kcal'],
                    ['p', 'Prot g'],
                    ['c', 'Carb g'],
                    ['f', 'Fat g'],
                  ] as const
                ).map(([key, label]) => (
                  <View key={key} style={{ flex: 1 }}>
                    <FieldLabel>{label}</FieldLabel>
                    <TextInput
                      value={custom[key]}
                      onChangeText={(v) => setCustom((c) => ({ ...c, [key]: v.replace(/[^\d]/g, '') }))}
                      placeholder="0"
                      placeholderTextColor={colors.textDim}
                      keyboardType="number-pad"
                      selectionColor={colors.gold}
                      style={s.macroInput}
                    />
                  </View>
                ))}
              </View>
              <View style={{ paddingTop: 14 }}>
                <PrimaryButton label="Add to log" disabled={!custom.name.trim()} onPress={addCustom} />
              </View>
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, justifyContent: 'flex-end' },
  backdrop: { position: 'absolute', inset: 0, backgroundColor: 'rgba(0,0,0,0.62)' },
  sheet: {
    flexShrink: 1,
    backgroundColor: colors.sheet,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingTop: 10,
    paddingHorizontal: 24,
  },
  grabber: { alignSelf: 'center', width: 40, height: 5, borderRadius: 3, backgroundColor: colors.borderStrong },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 16 },
  title: { fontFamily: fonts.extrabold, fontSize: 26, color: colors.text },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingTop: 2 },
  tabs: { flexDirection: 'row', paddingTop: 12 },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.border },
  tabOn: { borderBottomWidth: 3, borderBottomColor: colors.gold },
  tabText: { fontFamily: fonts.semibold, fontSize: 15, color: colors.textCaption },
  tabTextOn: { fontFamily: fonts.extrabold, color: colors.gold },
  search: {
    marginTop: 12,
    height: 48,
    borderRadius: 26,
    backgroundColor: colors.input,
    borderWidth: 1,
    borderColor: colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
  },
  searchInput: { flex: 1, height: '100%', fontFamily: fonts.regular, fontSize: 16, color: colors.text, padding: 0 },
  preset: { height: 62, flexDirection: 'row', alignItems: 'center', gap: 12 },
  divided: { borderTopWidth: 1, borderTopColor: colors.divider },
  presetName: { fontFamily: fonts.bold, fontSize: 15, color: colors.text },
  serving: { fontFamily: fonts.medium, color: colors.textMuted },
  presetMacros: { fontFamily: fonts.regular, fontSize: 12, color: colors.textCaption, paddingTop: 3 },
  addBtn: { height: 36, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, borderRadius: 10, borderWidth: 1, borderColor: colors.gold },
  addText: { fontFamily: fonts.extrabold, fontSize: 13, letterSpacing: 0.2, color: colors.gold },
  empty: { fontFamily: fonts.regular, fontSize: 13, color: colors.textCaption, paddingTop: 14 },
  macros: { flexDirection: 'row', gap: 8, paddingTop: 10 },
  macroInput: {
    height: 46,
    borderRadius: radii.input,
    backgroundColor: colors.input,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 12,
    fontFamily: fonts.regular,
    fontSize: 16,
    color: colors.text,
  },
});
