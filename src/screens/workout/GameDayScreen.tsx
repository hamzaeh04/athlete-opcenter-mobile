import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import type { RootStackParamList } from '../../navigation/types';
import { fonts, radii, makeStyles, useTheme } from '../../theme';
import { OutlineButton, PrimaryButton } from '../../components/ui';
import { AppScreen, Card } from '../../components/app';
import { Badge, IconTile, Segmented } from '../../components/onboarding';
import { useOnboarding } from '../../state/onboarding';
import type { IconComponent } from '../../assets/icons';
import { ArmCareMd, BaseballWatermark, BoltGoldMd, CalendarRed, HeartGold, Info2, NutritionGold } from '../../assets/icons';

type Props = NativeStackScreenProps<RootStackParamList, 'GameDay'>;

type Plan = 'pregame' | 'rest';

export default function GameDayScreen({ navigation, route }: Props) {
  const { colors } = useTheme();
  const s = useStyles();
  const { state: profile } = useOnboarding();
  const [plan, setPlan] = useState<Plan>('pregame');
  const throwsBall = profile.sports.length === 0 || profile.sports.some((s) => s === 'baseball' || s === 'softball');
  const dayAfterGame = route.params?.dayAfterGame ?? false;

  return (
    <AppScreen
      title="Game Day"
      onBack={navigation.goBack}
      bodyStyle={{ paddingHorizontal: 24, paddingTop: 16 }}
      footer={
        plan === 'pregame' ? (
          <PrimaryButton label="Start pre-game workout" onPress={() => navigation.navigate('Workout')} />
        ) : (
          <PrimaryButton label="Take the rest day" onPress={() => navigation.navigate('Main')} />
        )
      }
    >
      <LinearGradient
        colors={[colors.gameStart, colors.gameMid, colors.surface]}
        locations={[0, 0.55, 1]}
        start={{ x: 0.33, y: 0 }}
        end={{ x: 0.67, y: 1 }}
        style={s.hero}
      >
        <BaseballWatermark width={110} height={110} style={s.watermark} />
        <View style={s.live}>
          <View style={s.liveDot} />
          <Text style={s.liveText}>GAME DAY ACTIVE</Text>
        </View>
        <Text style={s.match}>vs Eagles · 6:00 PM</Text>
        <View style={s.source}>
          <CalendarRed width={14} height={14} />
          <Text style={s.sourceText}>From your calendar · Baseball</Text>
        </View>
      </LinearGradient>

      <Text style={s.section}>Choose today’s plan</Text>
      <Segmented<Plan>
        fontSize={13}
        options={[
          { value: 'pregame', label: 'Light pre-game workout' },
          { value: 'rest', label: 'Rest day' },
        ]}
        value={plan}
        onChange={setPlan}
        style={{ marginBottom: 14 }}
      />

      {plan === 'pregame' ? (
        <Row icon={BoltGoldMd} title="Pre-game workout" sub="Warmup · activation · light speed work" right={<Badge label="~20 min" />} />
      ) : null}
      {throwsBall ? (
        <Row icon={ArmCareMd} title="Pre-game arm care" sub="Baseball / Softball only" onPress={() => navigation.navigate('ArmCare')} />
      ) : null}
      <Row
        icon={NutritionGold}
        title="Game-day nutrition"
        sub="Meal 3–4 hrs before · snack 1–2 hrs before"
        onPress={() => navigation.navigate('Main', { screen: 'NutritionTab', params: { tab: 'timing' } })}
      />

      <View style={s.note}>
        <Info2 width={15} height={15} />
        <Text style={s.noteText}>No PR or 3RM test prompts today.</Text>
      </View>

      {dayAfterGame ? (
        <Card style={{ paddingHorizontal: 16, paddingVertical: 14 }}>
          <Text style={s.recovery}>
            <Text style={{ fontFamily: fonts.extrabold }}>Recovery workout?</Text>
            <Text style={{ color: colors.textMuted }}> Yesterday was Game Day.</Text>
          </Text>
          <View style={{ paddingTop: 12 }}>
            <OutlineButton label="Start recovery" icon={HeartGold} iconSize={16} height={44} tone="gold" onPress={() => navigation.navigate('Workout')} />
          </View>
        </Card>
      ) : null}
    </AppScreen>
  );
}

function Row({
  icon: Icon,
  title,
  sub,
  right,
  onPress,
}: {
  icon: IconComponent;
  title: string;
  sub: string;
  right?: React.ReactNode;
  onPress?: () => void;
}) {
  const s = useStyles();
  return (
    <Pressable onPress={onPress} disabled={!onPress} style={s.row}>
      <IconTile size={42} radius={radii.md}>
        <Icon width={20} height={20} />
      </IconTile>
      <View style={{ flex: 1 }}>
        <Text style={s.rowTitle}>{title}</Text>
        <Text style={s.rowSub}>{sub}</Text>
      </View>
      {right ?? (onPress ? <Text style={s.open}>Open</Text> : null)}
    </Pressable>
  );
}

const useStyles = makeStyles((colors) => ({
  hero: { borderRadius: 20, borderWidth: 1, borderColor: 'rgba(229,72,77,0.45)', padding: 18, overflow: 'hidden' },
  watermark: { position: 'absolute', right: -6, top: -6, opacity: 0.18 },
  live: {
    alignSelf: 'flex-start',
    height: 24,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    borderRadius: 12,
    backgroundColor: colors.dangerTint,
  },
  liveDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.dangerText },
  liveText: { fontFamily: fonts.bold, fontSize: 11, letterSpacing: 0.3, color: colors.dangerText },
  match: { fontFamily: fonts.black, fontSize: 26, letterSpacing: -0.4, color: colors.text, paddingTop: 10 },
  source: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingTop: 4 },
  sourceText: { fontFamily: fonts.regular, fontSize: 13, color: colors.dangerSoft },

  section: { fontFamily: fonts.extrabold, fontSize: 16, color: colors.text, paddingTop: 14, paddingBottom: 10 },

  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingHorizontal: 14,
    paddingVertical: 11,
    marginBottom: 8,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.divider,
    borderRadius: radii.card,
  },
  rowTitle: { fontFamily: fonts.extrabold, fontSize: 16, color: colors.text },
  rowSub: { fontFamily: fonts.regular, fontSize: 13, color: colors.textCaption, paddingTop: 2 },
  open: { fontFamily: fonts.bold, fontSize: 14, color: colors.gold },

  note: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingTop: 4, paddingBottom: 16 },
  noteText: { fontFamily: fonts.regular, fontSize: 13, color: colors.textCaption },
  recovery: { fontFamily: fonts.regular, fontSize: 14, color: colors.text },
}));
