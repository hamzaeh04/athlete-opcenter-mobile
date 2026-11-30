import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import type { RootStackParamList } from '../../navigation/types';
import { colors, fonts, goldDiagonal } from '../../theme';
import { PrimaryButton } from '../../components/ui';
import { Card, Footer, HeaderBar, IconSquare } from '../../components/app';
import { CheckSm, InfoGold, PlayGold } from '../../assets/icons';

type Props = NativeStackScreenProps<RootStackParamList, 'ArmCare'>;

type Tab = 'pre' | 'post' | 'rest';

// Sample protocols until the exercise library API is connected.
const PROTOCOLS: Record<Tab, { title: string; label: string; items: { name: string; dose: string }[] }> = {
  pre: {
    title: 'Pre-activity',
    label: 'Pre-activity protocol',
    items: [
      { name: 'Band External Rotation', dose: '2 × 15' },
      { name: 'Band Internal Rotation', dose: '2 × 12 each arm' },
      { name: 'Arm Circles', dose: '30 sec' },
      { name: 'Prone Y-T-W Raises', dose: '2 × 10' },
      { name: 'Wrist Flexion / Extension', dose: '1 × 20' },
      { name: 'Scap Push-Ups', dose: '2 × 12' },
      { name: 'Band Pull-Aparts', dose: '2 × 15' },
      { name: 'J-Band Throwers Series', dose: '1 round' },
    ],
  },
  post: {
    title: 'Post-activity',
    label: 'Post-activity protocol',
    items: [
      { name: 'Sleeper Stretch', dose: '2 × 30 sec' },
      { name: 'Cross-Body Stretch', dose: '2 × 30 sec' },
      { name: 'Light Band External Rotation', dose: '1 × 20' },
      { name: 'Forearm Massage', dose: '2 min' },
      { name: 'Ice (optional)', dose: '10 min' },
    ],
  },
  rest: {
    title: 'Rest day',
    label: 'Rest-day protocol',
    items: [
      { name: 'Side-Lying External Rotation', dose: '3 × 12' },
      { name: 'Prone Y-T-W Raises', dose: '3 × 10' },
      { name: 'Rhythmic Stabilization', dose: '3 × 20 sec' },
      { name: 'Wrist Roller', dose: '2 rounds' },
      { name: 'Thoracic Rotations', dose: '2 × 10' },
    ],
  },
};

export default function ArmCareScreen({ navigation }: Props) {
  const [tab, setTab] = useState<Tab>('pre');
  const [done, setDone] = useState<Record<string, boolean>>({ 'pre:0': true, 'pre:1': true, 'pre:2': true });
  const protocol = PROTOCOLS[tab];
  const count = protocol.items.filter((_, i) => done[`${tab}:${i}`]).length;

  const completeAll = () => {
    setDone((d) => ({ ...d, ...Object.fromEntries(protocol.items.map((_, i) => [`${tab}:${i}`, true])) }));
    navigation.goBack();
  };

  return (
    <SafeAreaView style={s.screen} edges={['top', 'left', 'right']}>
      <HeaderBar title="Arm Care" onBack={navigation.goBack} />
      <View style={s.tabs}>
        {(Object.keys(PROTOCOLS) as Tab[]).map((t) => {
          const on = t === tab;
          return (
            <Pressable key={t} onPress={() => setTab(t)} style={[s.tab, on && s.tabOn]}>
              <Text style={[s.tabText, on && s.tabTextOn]}>{PROTOCOLS[t].title}</Text>
            </Pressable>
          );
        })}
      </View>

      <ScrollView contentContainerStyle={s.body} showsVerticalScrollIndicator={false}>
        <View style={s.notice}>
          <InfoGold width={18} height={18} />
          <Text style={s.noticeText}>
            Today: Practice 4:00 PM → do <Text style={{ fontFamily: fonts.extrabold, color: colors.gold }}>Pre-activity</Text> before you throw.
          </Text>
        </View>

        <View style={s.head}>
          <Text style={s.title}>{protocol.label}</Text>
          <Text style={s.count}>
            <Text style={{ fontFamily: fonts.bold, color: colors.gold }}>{count}</Text> of {protocol.items.length} done
          </Text>
        </View>
        <View style={s.track}>
          <View style={[s.fill, { width: `${(count / protocol.items.length) * 100}%` }]} />
        </View>

        <Card style={{ paddingHorizontal: 14, marginTop: 8 }}>
          {protocol.items.map((item, i) => {
            const key = `${tab}:${i}`;
            const checked = !!done[key];
            return (
              <View key={key} style={[s.row, i > 0 && s.divided]}>
                <Pressable onPress={() => setDone((d) => ({ ...d, [key]: !checked }))} hitSlop={8} accessibilityRole="checkbox" accessibilityState={{ checked }}>
                  {checked ? (
                    <LinearGradient {...goldDiagonal} style={[s.check, { borderColor: colors.gold }]}>
                      <CheckSm width={14} height={14} />
                    </LinearGradient>
                  ) : (
                    <View style={s.check} />
                  )}
                </Pressable>
                <View style={{ flex: 1 }}>
                  <Text style={[s.name, checked && s.struck]}>{item.name}</Text>
                  <Text style={s.dose}>{item.dose}</Text>
                </View>
                <IconSquare
                  icon={PlayGold}
                  tone="gold"
                  size={40}
                  label={`${item.name} video`}
                  onPress={() => navigation.navigate('FormVideo', { exerciseId: 'armcare', name: item.name })}
                />
              </View>
            );
          })}
        </Card>
      </ScrollView>

      <Footer>
        <PrimaryButton label="Mark protocol complete" onPress={completeAll} />
      </Footer>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  tabs: { flexDirection: 'row' },
  tab: { flex: 1, alignItems: 'center', paddingTop: 14, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: colors.divider },
  tabOn: { borderBottomWidth: 3, borderBottomColor: colors.gold },
  tabText: { fontFamily: fonts.semibold, fontSize: 15, color: colors.textCaption },
  tabTextOn: { fontFamily: fonts.extrabold, color: colors.gold },
  body: { paddingTop: 16, paddingHorizontal: 24, paddingBottom: 24 },
  notice: {
    flexDirection: 'row',
    gap: 12,
    padding: 14,
    borderRadius: 14,
    backgroundColor: colors.goldTint,
    borderWidth: 1,
    borderColor: 'rgba(212,160,23,0.3)',
  },
  noticeText: { flex: 1, fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, color: colors.text },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 18, paddingBottom: 6 },
  title: { fontFamily: fonts.extrabold, fontSize: 17, color: colors.text },
  count: { fontFamily: fonts.regular, fontSize: 13, color: colors.textMuted },
  track: { height: 6, borderRadius: 3, backgroundColor: colors.divider, overflow: 'hidden', marginBottom: 6 },
  fill: { height: 6, borderRadius: 3, backgroundColor: colors.gold },
  row: { height: 64, flexDirection: 'row', alignItems: 'center', gap: 14 },
  divided: { borderTopWidth: 1, borderTopColor: colors.divider },
  check: { width: 24, height: 24, borderRadius: 7, borderWidth: 2, borderColor: colors.borderStrong, alignItems: 'center', justifyContent: 'center' },
  name: { fontFamily: fonts.bold, fontSize: 16, color: colors.text },
  struck: { color: colors.textCaption, textDecorationLine: 'line-through' },
  dose: { fontFamily: fonts.regular, fontSize: 13, color: colors.textCaption, paddingTop: 2 },
});
