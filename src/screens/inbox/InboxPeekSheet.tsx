import { useEffect } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import type { RootStackParamList } from '../../navigation/types';
import { fonts, makeStyles } from '../../theme';
import { SlideUp } from '../../components/SlideUp';
import { IconSquare } from '../../components/app';
import { useAccount } from '../../state/account';
import { CloseSm } from '../../assets/icons';
import { InboxRow, routeForItem } from './inboxShared';

type Props = NativeStackScreenProps<RootStackParamList, 'InboxPeek'>;

const PEEK = 3;

/** The bell: the latest reminders, with "See all" for the full list. */
export default function InboxPeekSheet({ navigation }: Props) {
  const s = useStyles();
  const insets = useSafeAreaInsets();
  const { inbox, unread, refreshInbox, markRead } = useAccount();
  const items = inbox.slice(0, PEEK);

  useEffect(() => {
    refreshInbox();
  }, [refreshInbox]);

  const open = (item: (typeof items)[number]) => {
    if (!item.read) markRead([item.id]);
    const route = routeForItem(item);
    navigation.goBack();
    if (route) route(navigation);
  };

  return (
    <SlideUp onDismiss={navigation.goBack} style={[s.sheet, { paddingBottom: Math.max(insets.bottom, 20) }]}>
      <View style={s.grabber} />
      <View style={s.head}>
        <View>
          <Text style={s.title}>Notifications</Text>
          <Text style={s.sub}>{unread ? `${unread} unread` : 'You’re all caught up'}</Text>
        </View>
        <IconSquare icon={CloseSm} tone="surface" size={36} onPress={navigation.goBack} label="Close" />
      </View>
      {items.length === 0 ? (
        <Text style={s.empty}>Reminders for workouts, game days, calendar events and 3RM tests show up here.</Text>
      ) : (
        items.map((item, i) => <InboxRow key={item.id} item={item} divided={i > 0} onPress={() => open(item)} />)
      )}
      <Pressable
        style={s.seeAll}
        onPress={() => {
          navigation.goBack();
          navigation.navigate('Inbox');
        }}
      >
        <Text style={s.seeAllText}>See all</Text>
      </Pressable>
    </SlideUp>
  );
}

const useStyles = makeStyles((colors) => ({
  sheet: { marginTop: 'auto', backgroundColor: colors.sheet, borderTopLeftRadius: 24, borderTopRightRadius: 24, borderTopWidth: 1, borderColor: colors.divider, paddingHorizontal: 20 },
  grabber: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: colors.border, marginTop: 10, marginBottom: 6 },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 10 },
  title: { fontFamily: fonts.extrabold, fontSize: 20, letterSpacing: -0.3, color: colors.text },
  sub: { fontFamily: fonts.regular, fontSize: 13, color: colors.textCaption, paddingTop: 2 },
  empty: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, color: colors.textMuted, paddingVertical: 18 },
  seeAll: { marginTop: 8, height: 44, borderRadius: 12, borderWidth: 1, borderColor: colors.gold, alignItems: 'center', justifyContent: 'center' },
  seeAllText: { fontFamily: fonts.extrabold, fontSize: 14, letterSpacing: 0.2, color: colors.gold },
}));
