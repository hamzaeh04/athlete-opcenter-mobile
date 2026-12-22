import { useEffect, useState } from 'react';
import { ActivityIndicator, Image, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import type { RootStackParamList } from '../../navigation/types';
import { api } from '../../api/endpoints';
import type { Measure, RecipeDetail } from '../../api/nutritionTypes';
import { fonts, radii, makeStyles, useTheme } from '../../theme';
import { FormError, PrimaryButton } from '../../components/ui';
import { AppScreen, Card } from '../../components/app';
import { fmtQty, fmtServings, scaleMacros, SLOTS, TINTS, useNutrition } from '../../state/nutrition';
import { ClockSm, ExternalGold, ForkWhite, InfoMd, PlusDark } from '../../assets/icons';

type Props = NativeStackScreenProps<RootStackParamList, 'Recipe'>;

const STEP = 0.25;
const MIN = 0.25;
const MAX = 10;

/** A measure for the portion: the recipe's amount × portion ÷ the servings it makes. */
const scaled = (m: Measure | null, by: number) => (m ? fmtQty(m.amount * by, m.unit) : null);

export default function RecipeScreen({ navigation, route }: Props) {
  const { colors } = useTheme();
  const s = useStyles();
  const { recipeId, slot, servings: suggested, name: knownName } = route.params;
  const { add } = useNutrition();
  const [recipe, setRecipe] = useState<RecipeDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [portion, setPortion] = useState(suggested ?? 1);

  // Each try (the first, and every "Try again") loads the recipe once.
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    api
      .recipe(recipeId)
      .then((r) => active && setRecipe(r))
      .catch(() => active && setError('This recipe couldn’t be loaded. Check your connection and try again.'));
    return () => {
      active = false;
    };
  }, [recipeId, attempt]);
  const retry = () => {
    setError(null);
    setAttempt((n) => n + 1);
  };

  const title = recipe?.name ?? knownName ?? 'Recipe';
  const macros = recipe ? scaleMacros(recipe.perServing, portion) : null;
  const by = recipe ? portion / recipe.servings : 1;

  const log = () => {
    if (!recipe || !macros) return;
    // The meal guide card shows "Logged" for a name that starts with the recipe's.
    const name = portion === 1 ? recipe.name : `${recipe.name} (${fmtServings(portion)})`;
    add({ slot, name, ...macros, source: 'guide' });
    navigation.navigate('Main', { screen: 'NutritionTab', params: { tab: 'log' } });
  };

  return (
    <AppScreen
      title="Recipe"
      onBack={navigation.goBack}
      footer={
        macros ? (
          <PrimaryButton
            label={`Log ${fmtServings(portion)} · ${macros.kcal} kcal`}
            leadingIcon={PlusDark}
            onPress={log}
          />
        ) : undefined
      }
    >
      <View style={s.hero}>
        <Svg style={StyleSheet.absoluteFill} viewBox="0 0 340 180" preserveAspectRatio="none">
          <Defs>
            <RadialGradient id="r" cx="90" cy="40" r="300" gradientUnits="userSpaceOnUse">
              <Stop offset="0" stopColor={TINTS[slot][0]} />
              <Stop offset="0.7" stopColor={TINTS[slot][1]} />
            </RadialGradient>
          </Defs>
          <Rect width="340" height="180" fill="url(#r)" />
        </Svg>
        <ForkWhite width={40} height={40} />
        {recipe?.image ? <Image source={{ uri: recipe.image }} style={StyleSheet.absoluteFill} resizeMode="cover" accessibilityIgnoresInvertColors /> : null}
      </View>

      <Text style={s.slot}>{SLOTS.find((x) => x.id === slot)?.label}</Text>
      <Text style={s.title}>{title}</Text>

      {!recipe && !error ? <ActivityIndicator color={colors.gold} style={{ paddingTop: 32 }} /> : null}
      {error ? (
        <View style={{ paddingTop: 16, gap: 12 }}>
          <FormError message={error} />
          <Pressable onPress={retry} style={s.retry} accessibilityRole="button">
            <Text style={s.link}>Try again</Text>
          </Pressable>
        </View>
      ) : null}

      {recipe && macros ? (
        <>
          <View style={s.meta}>
            {recipe.readyInMinutes ? (
              <View style={s.metaItem}>
                <ClockSm width={14} height={14} />
                <Text style={s.metaText}>{recipe.readyInMinutes} min</Text>
              </View>
            ) : null}
            <Text style={s.metaText}>Makes {fmtServings(recipe.servings)}</Text>
          </View>

          <Card style={s.portion}>
            <Text style={s.label}>Your portion</Text>
            <View style={s.stepperRow}>
              <StepButton label="−" disabled={portion <= MIN} onPress={() => setPortion((p) => Math.max(MIN, p - STEP))} a11y="Less" />
              <Text style={s.portionValue}>{fmtServings(portion)}</Text>
              <StepButton label="+" disabled={portion >= MAX} onPress={() => setPortion((p) => Math.min(MAX, p + STEP))} a11y="More" />
            </View>
            <View style={s.macros}>
              <Macro value={`${macros.kcal}`} label="kcal" color={colors.text} />
              <Macro value={`${macros.p} g`} label="Protein" color={colors.gold} />
              <Macro value={`${macros.c} g`} label="Carbs" color={colors.info} />
              <Macro value={`${macros.f} g`} label="Fat" color={colors.warning} />
            </View>
            {suggested && suggested !== 1 && portion === suggested ? (
              <Text style={s.hint}>Sized to today’s target for this meal.</Text>
            ) : null}
          </Card>

          <Text style={s.section}>Ingredients for {fmtServings(portion)}</Text>
          <Card style={s.list}>
            {recipe.ingredients.map((i, idx) => {
              const us = scaled(i.us, by);
              const metric = scaled(i.metric, by);
              const alt = metric && metric !== us ? metric : null;
              return (
                <View key={`${i.name}-${idx}`} style={[s.ingredient, idx > 0 && s.divided]}>
                  <Text style={s.qty}>{us ?? metric ?? ''}</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={s.ingredientName}>{i.name}</Text>
                    {alt ? <Text style={s.alt}>{alt}</Text> : null}
                  </View>
                </View>
              );
            })}
          </Card>

          {recipe.steps.length ? (
            <>
              <Text style={s.section}>Steps</Text>
              {recipe.steps.map((step, idx) => (
                <View key={idx} style={s.step}>
                  <View style={s.stepNum}>
                    <Text style={s.stepNumText}>{idx + 1}</Text>
                  </View>
                  <Text style={s.stepText}>{step}</Text>
                </View>
              ))}
            </>
          ) : recipe.sourceUrl ? (
            <Text style={s.hint}>The full method is on the recipe’s page below.</Text>
          ) : null}

          <View style={s.note}>
            <InfoMd width={16} height={16} />
            <Text style={s.noteText}>
              Calories and macros are estimates from the ingredients. Brands and cooking change them a little; weighing your ingredients gives the most accurate numbers.
              {recipe.source === 'built_in' ? ' Values from USDA FoodData Central.' : ''}
            </Text>
          </View>

          {recipe.source === 'spoonacular' ? (
            <View style={s.credits}>
              {recipe.sourceUrl ? (
                <Pressable onPress={() => Linking.openURL(recipe.sourceUrl!).catch(() => undefined)} style={s.creditRow} accessibilityRole="link">
                  <Text style={s.link}>Recipe from {recipe.sourceName ?? 'the original page'}</Text>
                  <ExternalGold width={14} height={14} />
                </Pressable>
              ) : null}
              <Pressable onPress={() => Linking.openURL('https://spoonacular.com/food-api').catch(() => undefined)} accessibilityRole="link">
                <Text style={s.powered}>Powered by Spoonacular</Text>
              </Pressable>
            </View>
          ) : null}
        </>
      ) : null}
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

function Macro({ value, label, color }: { value: string; label: string; color: string }) {
  const s = useStyles();
  return (
    <View style={{ flex: 1, alignItems: 'center' }}>
      <Text style={[s.macroValue, { color }]}>{value}</Text>
      <Text style={s.macroLabel}>{label}</Text>
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  hero: { height: 180, borderRadius: radii.card, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.hairline },
  slot: { fontFamily: fonts.extrabold, fontSize: 11, letterSpacing: 1.8, textTransform: 'uppercase', color: colors.gold, paddingTop: 16 },
  title: { fontFamily: fonts.extrabold, fontSize: 24, color: colors.text, paddingTop: 4 },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingTop: 8 },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  metaText: { fontFamily: fonts.regular, fontSize: 13, color: colors.textCaption },
  portion: { marginTop: 16, padding: 16 },
  label: { fontFamily: fonts.extrabold, fontSize: 11, letterSpacing: 1.6, textTransform: 'uppercase', color: colors.textCaption },
  stepperRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 12 },
  stepBtn: { width: 44, height: 44, borderRadius: 22, borderWidth: 1, borderColor: colors.gold, alignItems: 'center', justifyContent: 'center' },
  stepBtnText: { fontFamily: fonts.bold, fontSize: 22, color: colors.gold, lineHeight: 26 },
  portionValue: { fontFamily: fonts.extrabold, fontSize: 20, color: colors.text },
  macros: { flexDirection: 'row', paddingTop: 16 },
  macroValue: { fontFamily: fonts.black, fontSize: 18 },
  macroLabel: { fontFamily: fonts.regular, fontSize: 12, color: colors.textCaption, paddingTop: 2 },
  hint: { fontFamily: fonts.regular, fontSize: 12, color: colors.textCaption, paddingTop: 10 },
  section: { fontFamily: fonts.extrabold, fontSize: 17, color: colors.text, paddingTop: 22, paddingBottom: 10 },
  list: { paddingHorizontal: 16, paddingVertical: 4 },
  ingredient: { flexDirection: 'row', gap: 12, paddingVertical: 12 },
  divided: { borderTopWidth: 1, borderTopColor: colors.divider },
  qty: { width: 92, fontFamily: fonts.bold, fontSize: 14, color: colors.gold },
  ingredientName: { fontFamily: fonts.semibold, fontSize: 15, color: colors.text, textTransform: 'capitalize' },
  alt: { fontFamily: fonts.regular, fontSize: 12, color: colors.textCaption, paddingTop: 2 },
  step: { flexDirection: 'row', gap: 12, paddingBottom: 14 },
  stepNum: { width: 26, height: 26, borderRadius: 13, backgroundColor: colors.goldTint, alignItems: 'center', justifyContent: 'center' },
  stepNumText: { fontFamily: fonts.extrabold, fontSize: 13, color: colors.gold },
  stepText: { flex: 1, fontFamily: fonts.regular, fontSize: 15, lineHeight: 22, color: colors.textWarm },
  note: { flexDirection: 'row', gap: 10, marginTop: 10, padding: 14, borderRadius: 14, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.divider },
  noteText: { flex: 1, fontFamily: fonts.regular, fontSize: 12, lineHeight: 18, color: colors.textCaption },
  credits: { gap: 8, paddingTop: 14, paddingBottom: 8 },
  creditRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  link: { fontFamily: fonts.bold, fontSize: 14, color: colors.gold },
  powered: { fontFamily: fonts.regular, fontSize: 12, color: colors.textCaption, textDecorationLine: 'underline' },
  retry: { alignSelf: 'flex-start' },
}));
