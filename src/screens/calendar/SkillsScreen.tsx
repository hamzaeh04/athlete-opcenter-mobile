import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import type { RootStackParamList } from '../../navigation/types';
import { colors, fonts, goldDiagonal } from '../../theme';
import { AppScreen, Card, GlowCard, LinkText } from '../../components/app';
import { IconTile } from '../../components/onboarding';
import { SPORTS, SportId, useOnboarding } from '../../state/onboarding';
import { TEMPLATES, useSkills } from '../../state/skills';
import { ArmCareXs, ChevronRightMd, ChipBaseball15, ChipSoccer15, SportSoftballSm, TargetTile } from '../../assets/icons';
import type { IconComponent } from '../../assets/icons';

type Props = NativeStackScreenProps<RootStackParamList, 'Skills'>;

const SPORT_ICON: Record<SportId, IconComponent> = { baseball: ChipBaseball15, softball: SportSoftballSm, soccer: ChipSoccer15 };
const DEFAULT_POSITION: Record<SportId, string> = { baseball: 'Pitcher', softball: 'Pitcher', soccer: 'Midfielder' };

export default function SkillsScreen({ navigation }: Props) {
  const { state: profile } = useOnboarding();
  const { active } = useSkills();
  const sports: SportId[] = profile.sports.length ? profile.sports : ['baseball', 'soccer'];
  const [sport, setSport] = useState<SportId>(sports[0]);
  const position = (id: SportId) => profile.positions[id] ?? DEFAULT_POSITION[id];

  const key = `${sport === 'softball' ? 'baseball' : sport}:${position(sport)}`;
  const templates = TEMPLATES.filter((t) => t.for === key);
  const shown = templates.length ? templates : TEMPLATES.filter((t) => t.for.startsWith(sport === 'soccer' ? 'soccer' : 'baseball'));
  const activeTemplate = TEMPLATES.find((t) => t.id === active?.templateId);
  const progress = active && activeTemplate ? active.week / activeTemplate.weeks : 0;

  return (
    <AppScreen title="Skills" onBack={navigation.goBack} bodyStyle={{ paddingHorizontal: 24, paddingTop: 20 }}>
      <Text style={s.h1}>Practice plans</Text>
      <Text style={s.lead}>Templates for your sport and position.</Text>

      <View style={s.chips}>
        {sports.map((id) => {
          const on = id === sport;
          const Icon = SPORT_ICON[id];
          const inner = (
            <>
              <Icon width={15} height={15} tintColor={on ? colors.bg : colors.textSoft} />
              <Text style={[s.chipText, on && { fontFamily: fonts.extrabold, color: colors.bg }]}>
                {SPORTS[id].name} · {position(id)}
              </Text>
            </>
          );
          return on ? (
            <LinearGradient key={id} {...goldDiagonal} style={[s.chip, { borderColor: colors.gold }]}>
              {inner}
            </LinearGradient>
          ) : (
            <Pressable key={id} style={s.chip} onPress={() => setSport(id)}>
              {inner}
            </Pressable>
          );
        })}
      </View>

      {shown.map((t) => (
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
              <Text style={s.planMeta}>
                {t.drills} drills · {t.daysPerWeek} days / week · {t.weeks} weeks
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
      ))}

      {active && activeTemplate ? (
        <>
          <Text style={s.section}>Active plan</Text>
          <GlowCard style={{ padding: 16 }}>
            <View style={s.planHead}>
              <Text style={s.activeName}>{activeTemplate.name}</Text>
              <LinkText onPress={() => navigation.navigate('PracticePlan', { templateId: activeTemplate.id })}>Edit</LinkText>
            </View>
            <Text style={s.activeMeta}>
              Week {active.week} of {activeTemplate.weeks} · next session{' '}
              {active.time.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}
            </Text>
            <View style={s.track}>
              <View style={[s.fill, { width: `${progress * 100}%` }]} />
            </View>
          </GlowCard>
        </>
      ) : null}
    </AppScreen>
  );
}

const s = StyleSheet.create({
  h1: { fontFamily: fonts.extrabold, fontSize: 30, lineHeight: 36, letterSpacing: -0.6, color: colors.text },
  lead: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 22, color: colors.textMuted, paddingTop: 6, paddingBottom: 16 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingBottom: 16 },
  chip: {
    height: 38,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    borderRadius: 19,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  chipText: { fontFamily: fonts.semibold, fontSize: 14, color: colors.textSoft },
  plan: { flexDirection: 'row', alignItems: 'flex-start', gap: 14, padding: 16, marginBottom: 12 },
  planHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  planName: { flex: 1, fontFamily: fonts.extrabold, fontSize: 17, color: colors.text },
  planMeta: { fontFamily: fonts.regular, fontSize: 13, color: colors.textCaption, paddingTop: 4 },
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
  track: { marginTop: 12, height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.08)', overflow: 'hidden' },
  fill: { height: 6, borderRadius: 3, backgroundColor: colors.gold },
});
