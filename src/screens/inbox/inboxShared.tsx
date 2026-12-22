import { Pressable, Text, View } from 'react-native';

import type { ApiInboxItem } from '../../api/types';
import { fonts, makeStyles, useTheme } from '../../theme';
import type { IconComponent } from '../../assets/icons';
import { Bell, CatSpeed, CatStrength, ClockXs, TrophySm } from '../../assets/icons';

const KIND_ICON: Record<ApiInboxItem['kind'], IconComponent> = {
  workout: CatStrength,
  game_day: CatSpeed,
  calendar: ClockXs,
  three_rm: TrophySm,
  season: Bell,
  account: Bell,
};

/** Where tapping a reminder takes the athlete, from the `data` the API sent with it. */
export function routeForItem(item: ApiInboxItem): ((nav: { navigate: (...args: any[]) => void }) => void) | null {
  switch (item.data.screen) {
    case 'Workout':
      return (nav) => nav.navigate('Workout');
    case 'GameDay':
      return (nav) => nav.navigate('GameDay');
    case 'ThreeRMTest':
      return (nav) => nav.navigate('ThreeRMTest');
    case 'Calendar':
      return (nav) => nav.navigate('Main', { screen: 'CalendarTab' });
    default:
      return null;
  }
}

export function timeAgo(iso: string, now = new Date()): string {
  const mins = Math.max(0, Math.round((now.getTime() - new Date(iso).getTime()) / 60_000));
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  return days === 1 ? 'Yesterday' : `${days}d ago`;
}

export function InboxRow({ item, onPress, divided }: { item: ApiInboxItem; onPress: () => void; divided?: boolean }) {
  const { colors } = useTheme();
  const s = useStyles();
  const Icon = KIND_ICON[item.kind] ?? Bell;
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [s.row, divided && s.divided, pressed && { opacity: 0.8 }]}>
      <View style={[s.icon, !item.read && { backgroundColor: colors.goldTint }]}>
        <Icon width={16} height={16} />
      </View>
      <View style={{ flex: 1 }}>
        <View style={s.titleRow}>
          <Text style={[s.title, item.read && { color: colors.textMuted }]} numberOfLines={1}>
            {item.title}
          </Text>
          {!item.read ? <View style={s.dot} /> : null}
        </View>
        <Text style={s.body} numberOfLines={2}>
          {item.body}
        </Text>
        <Text style={s.when}>{timeAgo(item.at)}</Text>
      </View>
    </Pressable>
  );
}

const useStyles = makeStyles((colors) => ({
  row: { flexDirection: 'row', gap: 12, paddingVertical: 14 },
  divided: { borderTopWidth: 1, borderTopColor: colors.divider },
  icon: { width: 34, height: 34, borderRadius: 10, backgroundColor: colors.input, alignItems: 'center', justifyContent: 'center' },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { flex: 1, fontFamily: fonts.extrabold, fontSize: 15, color: colors.text },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.goldFill },
  body: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 18, color: colors.textCaption, paddingTop: 3 },
  when: { fontFamily: fonts.regular, fontSize: 11, color: colors.textHint, paddingTop: 4 },
}));
