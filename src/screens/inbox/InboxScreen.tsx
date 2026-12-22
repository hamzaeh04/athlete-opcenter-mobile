import { useCallback, useState } from 'react';
import { RefreshControl, Text } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import type { RootStackParamList } from '../../navigation/types';
import { fonts, makeStyles, useTheme } from '../../theme';
import { AppScreen, Card, LinkText } from '../../components/app';
import { useAccount } from '../../state/account';
import { InboxRow, routeForItem } from './inboxShared';

type Props = NativeStackScreenProps<RootStackParamList, 'Inbox'>;

/** Every reminder the API sent in the last 60 days. */
export default function InboxScreen({ navigation }: Props) {
  const { colors } = useTheme();
  const s = useStyles();
  const { inbox, unread, refreshInbox, markRead } = useAccount();
  const [refreshing, setRefreshing] = useState(false);

  useFocusEffect(
    useCallback(() => {
      refreshInbox();
    }, [refreshInbox]),
  );

  const refresh = async () => {
    setRefreshing(true);
    await refreshInbox();
    setRefreshing(false);
  };

  const open = (item: (typeof inbox)[number]) => {
    if (!item.read) markRead([item.id]);
    const route = routeForItem(item);
    if (route) route(navigation);
  };

  return (
    <AppScreen
      title="Notifications"
      onBack={navigation.goBack}
      right={unread ? <LinkText onPress={() => markRead('all')}>Mark all read</LinkText> : undefined}
      bodyStyle={{ paddingHorizontal: 24, paddingTop: 16 }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.gold} colors={[colors.gold]} progressBackgroundColor={colors.surface} />}
    >
      {inbox.length === 0 ? (
        <Text style={s.empty}>Nothing yet. Reminders for workouts, game days, calendar events and 3RM tests show up here.</Text>
      ) : (
        <Card style={{ paddingHorizontal: 16 }}>
          {inbox.map((item, i) => (
            <InboxRow key={item.id} item={item} divided={i > 0} onPress={() => open(item)} />
          ))}
        </Card>
      )}
    </AppScreen>
  );
}

const useStyles = makeStyles((colors) => ({
  empty: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, color: colors.textMuted, paddingTop: 24, textAlign: 'center' },
}));
