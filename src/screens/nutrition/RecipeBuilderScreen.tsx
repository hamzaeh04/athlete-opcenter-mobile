import { useState } from 'react';
import { ActivityIndicator, Alert, Linking, Pressable, Text, TextInput, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import type { RootStackParamList } from '../../navigation/types';
import type { FoodDetail, FoodResult, Macros } from '../../api/nutritionTypes';
import { fonts, radii, makeStyles, useTheme } from '../../theme';
import { FormError, PrimaryButton } from '../../components/ui';
import { AppScreen, Card } from '../../components/app';
import { FieldLabel, InputField } from '../../components/fields';
import { fmtServings, macroLine, recipeTotals, scaleMacros, useNutrition } from '../../state/nutrition';
import { newItemId } from '../../sync/syncedList';
import { CloseSm, Pencil, PlusGoldXs, Search, TrashRed } from '../../assets/icons';
import { useFoodPick, useFoodSearch } from './useFoodSearch';

type Props = NativeStackScreenProps<RootStackParamList, 'RecipeBuilder'>;

type Row = {
  key: string;
  /** Spoonacular's ingredient id. */
  id: number;
  name: string;
  grams: string;
  /** From Spoonacular (not saved); `null` while it can't be had. */
  per100: Macros | null;
  /** One kitchen portion from the lookup (not saved). */
  portion: FoodDetail['portion'];
};

const MAX_SERVINGS = 20;

export default function RecipeBuilderScreen({ navigation, route }: Props) {
  const { colors } = useTheme();
  const s = useStyles();
  const { recipes, saveRecipe, removeRecipe } = useNutrition();
  const editing = route.params?.recipeId ? recipes.find((r) => r.id === route.params?.recipeId) : undefined;

  const [name, setName] = useState(editing?.name ?? '');
  const [servings, setServings] = useState(editing?.servings ?? 1);
  const [rows, setRows] = useState<Row[]>(
    () => editing?.ingredients.map((i, n) => ({ key: `r${n}`, id: i.id, name: i.name, grams: String(i.grams), per100: i.per100, portion: null })) ?? [],
  );
  const [error, setError] = useState<string | null>(null);

  // Ingredient search (Spoonacular, through our server), as you type; a food's numbers are looked up when it's tapped.
  const [query, setQuery] = useState('');
  const term = query.trim();
  const search = useFoodSearch(term);
  const { pick, loading: lookingUp, error: pickError } = useFoodPick();

  const addFood = async (f: FoodResult) => {
    const food = await pick(f);
    if (!food) return;
    const grams = food.portion?.grams ?? 100;
    setRows((list) => [...list, { key: newItemId('ing'), id: food.id, name: food.name, grams: String(grams), per100: food.per100, portion: food.portion }]);
    setQuery('');
  };
  const setGrams = (key: string, grams: string) => setRows((list) => list.map((r) => (r.key === key ? { ...r, grams: grams.replace(/[^\d.]/g, '') } : r)));

  const ingredients = rows.map((r) => ({ id: r.id, name: r.name, grams: Number(r.grams) || 0, per100: r.per100 }));
  const totals = recipeTotals(ingredients);
  const whole = totals && scaleMacros(totals, 1);
  const each = totals && scaleMacros(totals, 1 / servings);

  const save = () => {
    if (!name.trim()) return setError('Give the recipe a name.');
    if (!ingredients.length) return setError('Add at least one ingredient.');
    if (ingredients.some((i) => i.grams <= 0 || i.grams > 5000)) return setError('Every ingredient needs an amount in grams (up to 5,000 g).');
    saveRecipe({ id: editing?.id ?? newItemId('recipe'), name: name.trim(), servings, ingredients });
    navigation.goBack();
  };

  const confirmDelete = () => {
    if (!editing) return;
    Alert.alert('Delete this recipe?', `“${editing.name}” will be removed from My recipes. Meals you already logged stay in your log.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          removeRecipe(editing.id);
          navigation.goBack();
        },
      },
    ]);
  };

  return (
    <AppScreen
      title={editing ? 'Edit recipe' : 'New recipe'}
      onBack={navigation.goBack}
      right={
        editing ? (
          <Pressable onPress={confirmDelete} hitSlop={8} accessibilityRole="button" accessibilityLabel="Delete recipe">
            <TrashRed width={20} height={20} />
          </Pressable>
        ) : undefined
      }
      footer={<PrimaryButton label="Save recipe" onPress={save} />}
      hideFooterWhileTyping
    >
      <InputField label="Recipe name" icon={Pencil} height={52} value={name} onChangeText={setName} placeholder="e.g. Overnight oats" maxLength={80} />

      <View style={{ paddingTop: 16 }}>
        <FieldLabel>Makes</FieldLabel>
      </View>
      <View style={s.stepperRow}>
        <StepButton label="−" disabled={servings <= 1} onPress={() => setServings((n) => Math.max(1, n - 1))} a11y="Fewer servings" />
        <Text style={s.servings}>{fmtServings(servings)}</Text>
        <StepButton label="+" disabled={servings >= MAX_SERVINGS} onPress={() => setServings((n) => Math.min(MAX_SERVINGS, n + 1))} a11y="More servings" />
      </View>

      <Text style={s.section}>Ingredients</Text>
      {rows.length ? (
        <Card style={s.list}>
          {rows.map((r, idx) => {
            const kcal = r.per100 ? Math.round((r.per100.kcal * (Number(r.grams) || 0)) / 100) : null;
            return (
              <View key={r.key} style={[s.row, idx > 0 && s.divided]}>
                <View style={s.rowTop}>
                  <Text style={s.rowName} numberOfLines={2}>
                    {r.name}
                  </Text>
                  <Pressable onPress={() => setRows((list) => list.filter((x) => x.key !== r.key))} hitSlop={10} style={s.removeBtn} accessibilityLabel={`Remove ${r.name}`}>
                    <CloseSm width={12} height={12} />
                  </Pressable>
                </View>
                <View style={s.rowBottom}>
                  <TextInput
                    value={r.grams}
                    onChangeText={(v) => setGrams(r.key, v)}
                    keyboardType="decimal-pad"
                    selectionColor={colors.gold}
                    style={s.grams}
                    accessibilityLabel={`${r.name}, grams`}
                  />
                  <Text style={s.unit}>g</Text>
                  <View style={{ flex: 1 }} />
                  <Text style={s.rowKcal}>{kcal === null ? '— kcal' : `${kcal} kcal`}</Text>
                </View>
                {r.portion ? (
                  <View style={s.portions}>
                    {[r.portion, { label: '100 g', grams: 100 }].map((p) => (
                      <Pressable key={p.label} onPress={() => setGrams(r.key, String(p.grams))} style={[s.portionChip, Number(r.grams) === p.grams && s.portionOn]}>
                        <Text style={s.portionText}>{p.label === '100 g' ? p.label : `${p.label} · ${p.grams} g`}</Text>
                      </Pressable>
                    ))}
                  </View>
                ) : null}
              </View>
            );
          })}
        </Card>
      ) : (
        <Text style={s.empty}>Search below and add each ingredient with its weight. Weighing them gives the most accurate calories.</Text>
      )}

      <View style={s.search}>
        <Search width={18} height={18} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Add an ingredient, e.g. rolled oats"
          placeholderTextColor={colors.textDim}
          selectionColor={colors.gold}
          style={s.searchInput}
          accessibilityLabel="Search ingredients"
        />
      </View>
      {search.searching ? <ActivityIndicator color={colors.gold} style={{ marginTop: 12 }} /> : null}
      {search.failed ? <Text style={s.empty}>Ingredient search isn’t available right now. Try again in a moment.</Text> : null}
      {search.off ? <Text style={s.empty}>Ingredient search isn’t set up on the server yet.</Text> : null}
      {search.results.map((f, i) => (
        <Pressable key={f.id} style={[s.result, i > 0 && s.divided]} onPress={() => addFood(f)} disabled={lookingUp !== null} accessibilityRole="button">
          <View style={{ flex: 1 }}>
            <Text style={s.resultName}>{f.name}</Text>
            <Text style={s.resultSub}>{f.unit ? `Tap to add 1 ${f.unit}` : 'Tap to add 100 g'}</Text>
          </View>
          {lookingUp === f.id ? <ActivityIndicator color={colors.gold} /> : <PlusGoldXs width={14} height={14} />}
        </Pressable>
      ))}
      {pickError ? <Text style={s.empty}>{pickError}</Text> : null}
      {search.noMatches ? <Text style={s.empty}>No matches. Try a simpler name, like “oats” or “chicken breast”.</Text> : null}

      {rows.length ? (
        <Card style={s.totals}>
          <Text style={s.totalLabel}>Per serving</Text>
          {each && whole ? (
            <>
              <Text style={s.totalValue}>
                {each.kcal} kcal <Text style={s.totalMacros}>· {macroLine(each)}</Text>
              </Text>
              {servings > 1 ? (
                <Text style={s.totalSub}>
                  Whole recipe: {whole.kcal} kcal · {macroLine(whole)}
                </Text>
              ) : null}
            </>
          ) : (
            <Text style={s.totalSub}>The numbers can’t be loaded right now. You can still save; they’ll show once they load.</Text>
          )}
          <Pressable onPress={() => Linking.openURL('https://spoonacular.com/food-api')} hitSlop={6} accessibilityRole="link">
            <Text style={s.source}>Nutrition data powered by Spoonacular</Text>
          </Pressable>
        </Card>
      ) : null}
      <FormError message={error} style={{ marginTop: 12 }} />
    </AppScreen>
  );
}

function StepButton({ label, onPress, disabled, a11y }: { label: string; onPress: () => void; disabled: boolean; a11y: string }) {
  const s = useStyles();
  return (
    <Pressable onPress={onPress} disabled={disabled} style={[s.stepBtn, disabled && { opacity: 0.35 }]} accessibilityRole="button" accessibilityLabel={a11y} hitSlop={6}>
      <Text style={s.stepBtnText}>{label}</Text>
    </Pressable>
  );
}

const useStyles = makeStyles((colors) => ({
  stepperRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 6 },
  stepBtn: { width: 44, height: 44, borderRadius: 22, borderWidth: 1, borderColor: colors.gold, alignItems: 'center', justifyContent: 'center' },
  stepBtnText: { fontFamily: fonts.bold, fontSize: 22, color: colors.gold, lineHeight: 26 },
  servings: { fontFamily: fonts.extrabold, fontSize: 18, color: colors.text },
  section: { fontFamily: fonts.extrabold, fontSize: 17, color: colors.text, paddingTop: 22, paddingBottom: 10 },
  list: { paddingHorizontal: 14, paddingVertical: 2 },
  row: { paddingVertical: 12, gap: 8 },
  divided: { borderTopWidth: 1, borderTopColor: colors.divider },
  rowTop: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  rowName: { flex: 1, fontFamily: fonts.semibold, fontSize: 15, color: colors.text },
  removeBtn: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.chip },
  rowBottom: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  grams: {
    width: 84,
    height: 40,
    borderRadius: radii.input,
    backgroundColor: colors.input,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 10,
    fontFamily: fonts.regular,
    fontSize: 15,
    color: colors.text,
  },
  unit: { fontFamily: fonts.medium, fontSize: 14, color: colors.textMuted },
  rowKcal: { fontFamily: fonts.bold, fontSize: 14, color: colors.text },
  portions: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  portionChip: { paddingHorizontal: 10, height: 28, borderRadius: 14, justifyContent: 'center', backgroundColor: colors.chip, borderWidth: 1, borderColor: 'transparent' },
  portionOn: { borderColor: colors.gold },
  portionText: { fontFamily: fonts.medium, fontSize: 12, color: colors.textMuted },
  empty: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 19, color: colors.textCaption, paddingTop: 10 },
  search: {
    marginTop: 14,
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
  result: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8 },
  resultName: { fontFamily: fonts.semibold, fontSize: 15, color: colors.text },
  resultSub: { fontFamily: fonts.regular, fontSize: 12, color: colors.textCaption, paddingTop: 2 },
  totals: { marginTop: 18, padding: 16, gap: 4 },
  totalLabel: { fontFamily: fonts.extrabold, fontSize: 11, letterSpacing: 1.6, textTransform: 'uppercase', color: colors.textCaption },
  totalValue: { fontFamily: fonts.black, fontSize: 20, color: colors.gold },
  totalMacros: { fontFamily: fonts.regular, fontSize: 14, color: colors.textMuted },
  totalSub: { fontFamily: fonts.regular, fontSize: 13, color: colors.textCaption },
  source: { fontFamily: fonts.regular, fontSize: 11, color: colors.textFaint, paddingTop: 6, textDecorationLine: 'underline' },
}));
