import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import type { RootStackParamList } from '../../navigation/types';
import type { ArmCareItem } from '../../api/workoutTypes';
import { api } from '../../api/endpoints';
import { fonts, goldDiagonal, makeStyles, useTheme } from '../../theme';
import { FormError, PrimaryButton } from '../../components/ui';
import { Card, Footer, HeaderBar } from '../../components/app';
import { errorMessage, useSession } from '../../state/session';
import { CheckSm, InfoGold } from '../../assets/icons';

type Props = NativeStackScreenProps<RootStackParamList, 'ArmCare'>;

type Tab = 'pre' | 'post' | 'rest';

const TABS: Record<Tab, { title: string; label: string; when: string }> = {
  pre: { title: 'Pre-activity', label: 'Pre-activity protocol', when: 'before you throw or lift' },
  post: { title: 'Post-activity', label: 'Post-activity protocol', when: 'after throwing or pitching' },
  rest: { title: 'Rest day', label: 'Rest-day protocol', when: 'on days off from throwing' },
};

/** The supplied Arm Care Protocol (baseball and softball), by phase. */
export default function ArmCareScreen({ navigation }: Props) {
  const { colors } = useTheme();
  const s = useStyles();
  const profile = useSession().me?.profile;
  const sport = profile?.activeSport ?? profile?.primarySport ?? 'baseball';
  const [tab, setTab] = useState<Tab>('pre');
  const [items, setItems] = useState<ArmCareItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<Record<string, boolean>>({});

  useEffect(() => {
    let active = true;
    api
      .armCare(sport)
      .then((list) => active && setItems(list))
      .catch((e) => active && setError(errorMessage(e)));
    return () => {
      active = false;
    };
  }, [sport]);

  const protocol = (items ?? []).filter((item) => item.phase === tab);
  const count = protocol.filter((item) => done[item.id]).length;

  const completeAll = () => {
    setDone((d) => ({ ...d, ...Object.fromEntries(protocol.map((item) => [item.id, true])) }));
    navigation.goBack();
  };

  return (
    <SafeAreaView style={s.screen} edges={['top', 'left', 'right']}>
      <HeaderBar title="Arm Care" onBack={navigation.goBack} />
      <View style={s.tabs}>
        {(Object.keys(TABS) as Tab[]).map((t) => {
          const on = t === tab;
          return (
            <Pressable key={t} onPress={() => setTab(t)} style={[s.tab, on && s.tabOn]}>
              <Text style={[s.tabText, on && s.tabTextOn]}>{TABS[t].title}</Text>
            </Pressable>
          );
        })}
      </View>

      <ScrollView contentContainerStyle={s.body} showsVerticalScrollIndicator={false}>
        <View style={s.notice}>
          <InfoGold width={18} height={18} />
          <Text style={s.noticeText}>
            Do the <Text style={{ fontFamily: fonts.extrabold, color: colors.gold }}>{TABS[tab].title}</Text> protocol {TABS[tab].when}.
          </Text>
        </View>

        {!items && !error ? <ActivityIndicator color={colors.gold} style={{ marginTop: 30 }} /> : null}
        <FormError message={error} style={{ paddingTop: 16 }} />
        {items && items.length === 0 ? <Text style={[s.dose, { paddingTop: 16 }]}>Arm care is for baseball and softball athletes.</Text> : null}

        {protocol.length ? (
          <>
            <View style={s.head}>
              <Text style={s.title}>{TABS[tab].label}</Text>
              <Text style={s.count}>
                <Text style={{ fontFamily: fonts.bold, color: colors.gold }}>{count}</Text> of {protocol.length} done
              </Text>
            </View>
            <View style={s.track}>
              <View style={[s.fill, { width: `${(count / protocol.length) * 100}%` }]} />
            </View>

            <Card style={{ paddingHorizontal: 14, marginTop: 8 }}>
              {protocol.map((item, i) => {
                const checked = !!done[item.id];
                return (
                  <View key={item.id} style={[s.row, i > 0 && s.divided]}>
                    <Pressable onPress={() => setDone((d) => ({ ...d, [item.id]: !checked }))} hitSlop={8} accessibilityRole="checkbox" accessibilityState={{ checked }}>
                      {checked ? (
                        <LinearGradient {...goldDiagonal} style={[s.check, { borderColor: colors.goldFill }]}>
                          <CheckSm width={14} height={14} />
                        </LinearGradient>
                      ) : (
                        <View style={s.check} />
                      )}
                    </Pressable>
                    <View style={{ flex: 1 }}>
                      <Text style={[s.name, checked && s.struck]}>{item.name}</Text>
                      <Text style={s.dose}>
                        {item.dose}
                        {item.notes ? ` · ${item.notes}` : ''}
                      </Text>
                    </View>
                  </View>
                );
              })}
            </Card>
          </>
        ) : null}
      </ScrollView>

      <Footer>
        <PrimaryButton label="Mark protocol complete" disabled={!protocol.length} onPress={completeAll} />
      </Footer>
    </SafeAreaView>
  );
}

const useStyles = makeStyles((colors) => ({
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
  fill: { height: 6, borderRadius: 3, backgroundColor: colors.goldFill },
  row: { minHeight: 64, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', gap: 14 },
  divided: { borderTopWidth: 1, borderTopColor: colors.divider },
  check: { width: 24, height: 24, borderRadius: 7, borderWidth: 2, borderColor: colors.borderStrong, alignItems: 'center', justifyContent: 'center' },
  name: { fontFamily: fonts.bold, fontSize: 16, color: colors.text },
  struck: { color: colors.textCaption, textDecorationLine: 'line-through' },
  dose: { fontFamily: fonts.regular, fontSize: 13, color: colors.textCaption, paddingTop: 2 },
}));
