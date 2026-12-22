import { ActivityIndicator, Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { useState } from 'react';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import type { RootStackParamList } from '../../navigation/types';
import { fonts, makeStyles, useTheme } from '../../theme';
import { AppScreen, Card, GlowCard, LinkText } from '../../components/app';
import { IconTile } from '../../components/onboarding';
import { FormError } from '../../components/ui';
import { SPORTS, SportId } from '../../state/onboarding';
import { SkillTemplate, useSkills } from '../../state/skills';
import { ArmCareXs, ChevronRightMd, TargetTile } from '../../assets/icons';

type Props = NativeStackScreenProps<RootStackParamList, 'Skills'>;

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/** "16:30" → "4:30 PM". */
const clock = (time: string) => {
  const [h, m] = time.split(':').map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
};

export default function SkillsScreen({ navigation }: Props) {
  const { colors } = useTheme();
  const s = useStyles();
  const { overview, plans, loading, error, refresh } = useSkills();
  const [refreshing, setRefreshing] = useState(false);
  const sport = overview?.sport as SportId | null | undefined;
  const position = overview?.position ?? null;
  const templates = overview?.templates ?? [];
  const mine = templates.filter((t) => t.position === position);
  const others = templates.filter((t) => t.position !== position);

  const card = (t: SkillTemplate) => (
    <Pressable key={t.id} onPress={() => navigation.navigate('PracticePlan', { templateId: t.id })}>
      <Card style={s.plan}>
        <IconTile size={44} radius={12}>
          <TargetTile width={22} height={22} />
        </IconTile>
        <View style={{ flex: 1 }}>
          <View style={s.planHead}>
            <Text style={s.planName} numberOfLines={1}>
              {t.name}
            </Text>
            <ChevronRightMd width={18} height={18} />
          </View>
          <Text style={s.planFocus}>{t.focus}</Text>
          <Text style={s.planMeta}>
            {t.drills.length} drills · {t.daysPerWeek} days / week · {t.weeks} weeks · {t.minutes} min
            {t.position !== position ? ` · ${t.position}` : ''}
          </Text>
          {t.armCare ? (
            <View style={s.armTag}>
              <ArmCareXs width={12} height={12} />
              <Text style={s.armTagText}>Arm care linked</Text>
            </View>
          ) : null}
        </View>
      </Card>
    </Pressable>
  );

  return (
    <AppScreen title="Skills" onBack={navigation.goBack} scroll={false} bodyStyle={{ paddingHorizontal: 0, paddingTop: 0, paddingBottom: 0 }}>
      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 24, paddingTop: 20, paddingBottom: 32 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              refresh().finally(() => setRefreshing(false));
            }}
            tintColor={colors.gold}
          />
        }
      >
        <Text style={s.h1}>Practice plans</Text>
        <Text style={s.lead}>
          {sport ? `For ${SPORTS[sport]?.name ?? sport}${position ? ` · ${position}` : ''}. ` : ''}Pick a plan and its sessions go on your calendar, where
          you can move or delete any of them.
        </Text>

        {plans.length ? <Text style={s.section}>{plans.length === 1 ? 'Active plan' : `Active plans · ${plans.length}`}</Text> : null}
        {plans.map((plan) => (
          <GlowCard key={plan.templateId} style={{ padding: 16, marginBottom: 12 }}>
            <View style={s.planHead}>
              <Text style={s.activeName}>{plan.name}</Text>
              <LinkText onPress={() => navigation.navigate('PracticePlan', { templateId: plan.templateId })}>Edit</LinkText>
            </View>
            <Text style={s.activeMeta}>
              {plan.week === 0
                ? `Starts ${plan.startDate}`
                : plan.week > plan.weeks
                  ? 'Finished · start it again from Edit'
                  : `Week ${plan.week} of ${plan.weeks}`}
              {' · '}
              {plan.days
                .slice()
                .sort()
                .map((d) => DAY_NAMES[d])
                .join(', ')}{' '}
              at {clock(plan.time)}
            </Text>
            <View style={s.track}>
              <View style={[s.fill, { width: `${Math.min(1, Math.max(0, (plan.week - 1) / plan.weeks)) * 100}%` }]} />
            </View>
          </GlowCard>
        ))}

        {loading && !overview ? <ActivityIndicator color={colors.gold} style={{ paddingVertical: 24 }} /> : null}
        {error && !overview ? <FormError message={error} /> : null}

        {mine.length ? <Text style={s.section}>For your position</Text> : null}
        {mine.map(card)}
        {others.length ? <Text style={s.section}>{`Other ${sport ? (SPORTS[sport]?.name ?? '') : ''} plans`}</Text> : null}
        {others.map(card)}
      </ScrollView>
    </AppScreen>
  );
}

const useStyles = makeStyles((colors) => ({
  h1: { fontFamily: fonts.extrabold, fontSize: 30, lineHeight: 36, letterSpacing: -0.6, color: colors.text },
  lead: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 22, color: colors.textMuted, paddingTop: 6, paddingBottom: 16 },
  plan: { flexDirection: 'row', alignItems: 'flex-start', gap: 14, padding: 16, marginBottom: 12 },
  planHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  planName: { flex: 1, fontFamily: fonts.extrabold, fontSize: 17, color: colors.text },
  planFocus: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 18, color: colors.textWarm, paddingTop: 4 },
  planMeta: { fontFamily: fonts.regular, fontSize: 12, color: colors.textCaption, paddingTop: 6 },
  armTag: {
    alignSelf: 'flex-start',
    marginTop: 10,
    height: 24,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    borderRadius: 12,
    backgroundColor: colors.goldTint,
    borderWidth: 1,
    borderColor: 'rgba(212,160,23,0.3)',
  },
  armTagText: { fontFamily: fonts.bold, fontSize: 11, letterSpacing: 0.3, color: colors.gold },
  section: { fontFamily: fonts.semibold, fontSize: 12, letterSpacing: 0.8, textTransform: 'uppercase', color: colors.textMuted, paddingVertical: 8 },
  activeName: { flex: 1, fontFamily: fonts.extrabold, fontSize: 17, color: colors.gold },
  activeMeta: { fontFamily: fonts.regular, fontSize: 13, color: colors.textWarm, paddingTop: 4 },
  track: { marginTop: 12, height: 6, borderRadius: 3, backgroundColor: colors.track, overflow: 'hidden' },
  fill: { height: 6, borderRadius: 3, backgroundColor: colors.goldFill },
}));
