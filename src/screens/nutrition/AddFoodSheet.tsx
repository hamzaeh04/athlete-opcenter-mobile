import { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Linking, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import type { RootStackParamList } from '../../navigation/types';
import type { FoodDetail, FoodResult } from '../../api/nutritionTypes';
import { fonts, radii, makeStyles, useTheme } from '../../theme';
import { SlideUp } from '../../components/SlideUp';
import { OutlineButton, PrimaryButton } from '../../components/ui';
import { IconSquare } from '../../components/app';
import { Chip } from '../../components/onboarding';
import { FieldLabel, InputField } from '../../components/fields';
import { macroLine, PRESETS, Slot, SLOTS, useNutrition } from '../../state/nutrition';
import type { MyRecipe } from '../../state/nutrition';
import { CloseSm, Pencil, PlusGold, PlusGoldXs, Search } from '../../assets/icons';
import { useFoodPick, useFoodSearch } from './useFoodSearch';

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
  const { colors } = useTheme();
  const s = useStyles();
  const insets = useSafeAreaInsets();
  const { add, recipes } = useNutrition();
  const [slot, setSlot] = useState<Slot>(defaultSlot);
  const [mode, setMode] = useState<'preset' | 'custom'>('preset');
  const [query, setQuery] = useState('');
  const [custom, setCustom] = useState({ name: '', kcal: '', p: '', c: '', f: '' });

  const presets = PRESETS.filter((p) => p.name.toLowerCase().includes(query.trim().toLowerCase()));

  // Foods from Spoonacular: searched as you type; a food's numbers are looked up when it's tapped.
  const term = query.trim();
  const search = useFoodSearch(term);
  const results = search.results;
  const { pick: lookUp, loading: lookingUp, error: pickError } = useFoodPick();
  const [picked, setPicked] = useState<{ food: FoodDetail; grams: string } | null>(null);
  const pick = async (food: FoodResult) => {
    const detail = await lookUp(food);
    if (detail) setPicked({ food: detail, grams: String(detail.portion?.grams ?? 100) });
  };
  const gramsNum = Number(picked?.grams) || 0;
  const scaled = picked
    ? (['kcal', 'p', 'c', 'f'] as const).reduce((m, k) => ({ ...m, [k]: Math.round((picked.food.per100[k] * gramsNum) / 100) }), { kcal: 0, p: 0, c: 0, f: 0 })
    : null;
  const addFood = () => {
    if (!picked || !scaled || gramsNum <= 0) return;
    add({ slot, name: `${picked.food.name} (${gramsNum} g)`, ...scaled, source: 'custom' });
    navigation.navigate('Main', { screen: 'NutritionTab', params: { tab: 'log' } });
  };

  const addPreset = (p: (typeof PRESETS)[number]) => {
    add({ ...p, slot, source: 'preset' });
    navigation.navigate('Main', { screen: 'NutritionTab', params: { tab: 'log' } });
  };

  const addRecipe = (r: MyRecipe) => {
    if (!r.perServing) return;
    add({ slot, name: r.name, ...r.perServing, source: 'recipe' });
    navigation.navigate('Main', { screen: 'NutritionTab', params: { tab: 'log' } });
  };

  const addCustom = () => {
    const n = (v: string) => Number(v) || 0;
    if (!custom.name.trim()) return;
    add({ slot, name: custom.name.trim(), kcal: n(custom.kcal), p: n(custom.p), c: n(custom.c), f: n(custom.f), source: 'custom' });
    navigation.navigate('Main', { screen: 'NutritionTab', params: { tab: 'log' } });
  };

  return (
    <KeyboardAvoidingView behavior="padding" style={s.root}>
      <Pressable style={s.backdrop} onPress={navigation.goBack} accessibilityLabel="Dismiss" />
      <SlideUp onDismiss={navigation.goBack} style={[s.sheet, { marginTop: insets.top + 24 }]}>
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
                  placeholder="Search foods"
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
                    <Text style={s.contents}>{p.contents}</Text>
                  </View>
                  <Pressable style={s.addBtn} onPress={() => addPreset(p)}>
                    <PlusGoldXs width={14} height={14} />
                    <Text style={s.addText}>Add</Text>
                  </Pressable>
                </View>
              ))}
              {picked && scaled ? (
                <View style={s.pickedCard}>
                  <Text style={s.presetName}>{picked.food.name}</Text>
                  <View style={s.gramsRow}>
                    <TextInput
                      value={picked.grams}
                      onChangeText={(v) => setPicked((p) => (p ? { ...p, grams: v.replace(/[^\d.]/g, '') } : p))}
                      keyboardType="decimal-pad"
                      selectionColor={colors.gold}
                      style={[s.macroInput, { width: 90 }]}
                      accessibilityLabel="Amount in grams"
                    />
                    <Text style={s.serving}>grams</Text>
                    <View style={{ flex: 1 }} />
                    <Pressable style={s.addBtn} onPress={addFood} disabled={gramsNum <= 0}>
                      <PlusGoldXs width={14} height={14} />
                      <Text style={s.addText}>Add</Text>
                    </Pressable>
                  </View>
                  {picked.food.portion ? (
                    <View style={s.portions}>
                      {[picked.food.portion, { label: '100 g', grams: 100 }].map((p) => (
                        <Pressable
                          key={p.label}
                          onPress={() => setPicked((cur) => (cur ? { ...cur, grams: String(p.grams) } : cur))}
                          style={[s.portionChip, gramsNum === p.grams && s.portionOn]}
                        >
                          <Text style={s.portionText}>{p.label === '100 g' ? p.label : `${p.label} · ${p.grams} g`}</Text>
                        </Pressable>
                      ))}
                    </View>
                  ) : null}
                  <Text style={s.presetMacros}>
                    {scaled.kcal} kcal · {macroLine(scaled)}
                  </Text>
                  <Pressable onPress={() => setPicked(null)} hitSlop={8} style={{ alignSelf: 'flex-start', paddingTop: 8 }}>
                    <Text style={s.cancelLink}>Choose a different food</Text>
                  </Pressable>
                </View>
              ) : results.length ? (
                <>
                  <Text style={s.resultsLabel}>More foods</Text>
                  {results.map((r, i) => (
                    <Pressable key={r.id} style={[s.preset, i > 0 && s.divided]} onPress={() => pick(r)} disabled={lookingUp !== null} accessibilityRole="button">
                      <View style={{ flex: 1 }}>
                        <Text style={s.presetName}>{r.name}</Text>
                        <Text style={s.presetMacros}>Tap to set the amount</Text>
                      </View>
                      {lookingUp === r.id ? <ActivityIndicator color={colors.gold} /> : null}
                    </Pressable>
                  ))}
                  {pickError ? <Text style={s.empty}>{pickError}</Text> : null}
                </>
              ) : null}
              {results.length || picked ? <Credit /> : null}
              {search.searching ? <ActivityIndicator color={colors.gold} style={{ marginTop: 14 }} /> : null}
              {search.failed ? <Text style={s.empty}>Food search isn’t available right now. Use a preset or the Custom meal tab.</Text> : null}
              {presets.length === 0 && !results.length && !search.searching && !picked && !search.failed ? <Text style={s.empty}>No matches — try the Custom meal tab.</Text> : null}
            </>
          ) : (
            <>
              <Text style={s.resultsLabel}>My recipes</Text>
              {recipes.length ? (
                recipes.map((r, i) => (
                  <View key={r.id} style={[s.preset, i > 0 && s.divided]}>
                    <Pressable style={{ flex: 1 }} onPress={() => navigation.navigate('RecipeBuilder', { recipeId: r.id })} accessibilityRole="button" accessibilityHint="Edit recipe">
                      <Text style={s.presetName}>
                        {r.name} <Text style={s.serving}>· 1 serving</Text>
                      </Text>
                      <Text style={s.presetMacros}>
                        {r.perServing ? `${r.perServing.kcal} kcal · ${macroLine(r.perServing)}` : 'Nutrition can’t be loaded right now'}
                      </Text>
                      <Text style={s.contents}>
                        {r.ingredients.length} ingredient{r.ingredients.length === 1 ? '' : 's'} · makes {r.servings} · tap to edit
                      </Text>
                    </Pressable>
                    <Pressable style={[s.addBtn, !r.perServing && { opacity: 0.35 }]} onPress={() => addRecipe(r)} disabled={!r.perServing}>
                      <PlusGoldXs width={14} height={14} />
                      <Text style={s.addText}>Add</Text>
                    </Pressable>
                  </View>
                ))
              ) : (
                <Text style={s.empty}>Build a meal from its ingredients and weights once, then log it in one tap.</Text>
              )}
              <View style={{ paddingTop: 12 }}>
                <OutlineButton label="Create a recipe" icon={PlusGold} iconSize={16} height={48} tone="gold" onPress={() => navigation.navigate('RecipeBuilder')} />
              </View>

              <Text style={[s.resultsLabel, { paddingTop: 22 }]}>Or enter the numbers</Text>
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
      </SlideUp>
    </KeyboardAvoidingView>
  );
}

/** Spoonacular's terms ask apps to show where the data comes from. */
function Credit() {
  const s = useStyles();
  return (
    <Pressable onPress={() => Linking.openURL('https://spoonacular.com/food-api')} hitSlop={6} style={{ paddingTop: 10 }} accessibilityRole="link">
      <Text style={s.credit}>Food data powered by Spoonacular</Text>
    </Pressable>
  );
}

const useStyles = makeStyles((colors) => ({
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
  preset: { minHeight: 62, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', gap: 12 },
  contents: { fontFamily: fonts.regular, fontSize: 12, color: colors.textFaint, paddingTop: 2 },
  portions: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  portionChip: { paddingHorizontal: 10, height: 28, borderRadius: 14, justifyContent: 'center', backgroundColor: colors.chip, borderWidth: 1, borderColor: 'transparent' },
  portionOn: { borderColor: colors.gold },
  portionText: { fontFamily: fonts.medium, fontSize: 12, color: colors.textMuted },
  divided: { borderTopWidth: 1, borderTopColor: colors.divider },
  presetName: { fontFamily: fonts.bold, fontSize: 15, color: colors.text },
  serving: { fontFamily: fonts.medium, color: colors.textMuted },
  presetMacros: { fontFamily: fonts.regular, fontSize: 12, color: colors.textCaption, paddingTop: 3 },
  addBtn: { height: 36, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, borderRadius: 10, borderWidth: 1, borderColor: colors.gold },
  addText: { fontFamily: fonts.extrabold, fontSize: 13, letterSpacing: 0.2, color: colors.gold },
  pickedCard: { marginTop: 14, padding: 14, borderRadius: radii.input, borderWidth: 1, borderColor: colors.goldBorder, backgroundColor: colors.input, gap: 8 },
  gramsRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  resultsLabel: { fontFamily: fonts.extrabold, fontSize: 11, letterSpacing: 1.6, textTransform: 'uppercase', color: colors.textCaption, paddingTop: 16 },
  cancelLink: { fontFamily: fonts.bold, fontSize: 13, color: colors.gold },
  credit: { fontFamily: fonts.regular, fontSize: 11, color: colors.textFaint, textDecorationLine: 'underline' },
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
}));
