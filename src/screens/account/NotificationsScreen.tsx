import { useCallback, useState } from 'react';
import { AppState, Linking, Platform, Pressable, Text, View } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import * as Notifications from 'expo-notifications';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import type { RootStackParamList } from '../../navigation/types';
import { fonts, makeStyles, useTheme } from '../../theme';
import { AppScreen, Card } from '../../components/app';
import { formatTime } from '../../state/calendar';
import { NotificationPrefs, useAccount } from '../../state/account';
import { BellRed, ChevronRightXs, ClockGoldSm, ExternalGold } from '../../assets/icons';

type Props = NativeStackScreenProps<RootStackParamList, 'Notifications'>;

export default function NotificationsScreen({ navigation }: Props) {
  const { colors, scheme } = useTheme();
  const s = useStyles();
  const { state, setNotifications } = useAccount();
  const prefs = state.notifications;
  const [blocked, setBlocked] = useState(false);
  const [pickTime, setPickTime] = useState(false);

  // Re-check the OS permission whenever the screen is shown or the app returns from Settings.
  useFocusEffect(
    useCallback(() => {
      const check = () => Notifications.getPermissionsAsync().then((p) => setBlocked(p.status === 'denied'));
      check();
      const sub = AppState.addEventListener('change', (st) => st === 'active' && check());
      return () => sub.remove();
    }, []),
  );

  const toggle = (key: keyof Omit<NotificationPrefs, 'reminderTime'>) => setNotifications({ [key]: !prefs[key] });

  return (
    <AppScreen title="Notifications" onBack={navigation.goBack} bodyStyle={{ paddingHorizontal: 24, paddingTop: 16 }}>
      {blocked ? (
        <View style={s.blocked}>
          <View style={s.blockedHead}>
            <BellRed width={18} height={18} />
            <Text style={s.blockedTitle}>Notifications are off</Text>
          </View>
          <Text style={s.blockedBody}>Notifications are off for AthleteOpCenter in your phone settings.</Text>
          <Pressable style={s.settingsBtn} onPress={() => Linking.openSettings()}>
            <ExternalGold width={14} height={14} />
            <Text style={s.settingsText}>Open phone settings</Text>
          </Pressable>
        </View>
      ) : null}

      <Card style={{ paddingHorizontal: 16 }}>
        <ToggleRow title="Workout reminders" sub="Daily reminder on training days" value={prefs.workout} onToggle={() => toggle('workout')} />
        {prefs.workout ? (
          <>
            <Pressable style={[s.timeRow, s.divided]} onPress={() => setPickTime((o) => !o)}>
              <View style={s.timeLeft}>
                <ClockGoldSm width={15} height={15} />
                <Text style={s.timeLabel}>Reminder time</Text>
              </View>
              <View style={s.timeLeft}>
                <Text style={s.timeValue}>{formatTime(prefs.reminderTime)}</Text>
                <ChevronRightXs width={15} height={15} />
              </View>
            </Pressable>
            {pickTime ? (
              <DateTimePicker
                value={prefs.reminderTime}
                mode="time"
                display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                themeVariant={scheme}
                textColor={colors.text}
                onChange={(e, d) => {
                  if (Platform.OS !== 'ios') setPickTime(false);
                  if (e.type === 'set' && d) setNotifications({ reminderTime: d });
                }}
              />
            ) : null}
          </>
        ) : null}
        <ToggleRow title="Game Day alerts" sub="Morning of a Game event" value={prefs.gameDay} onToggle={() => toggle('gameDay')} divided />
        <ToggleRow title="Calendar event reminders" sub="Uses each event's reminder setting" value={prefs.calendar} onToggle={() => toggle('calendar')} divided />
        <ToggleRow title="3RM test due" sub="When your 2-month test is due" value={prefs.threeRM} onToggle={() => toggle('threeRM')} divided />
      </Card>
    </AppScreen>
  );
}

function ToggleRow({ title, sub, value, onToggle, divided }: { title: string; sub: string; value: boolean; onToggle: () => void; divided?: boolean }) {
  const { colors } = useTheme();
  const s = useStyles();
  return (
    <Pressable style={[s.toggleRow, divided && s.divided]} onPress={onToggle} accessibilityRole="switch" accessibilityState={{ checked: value }}>
      <View style={{ flex: 1 }}>
        <Text style={s.toggleTitle}>{title}</Text>
        <Text style={s.toggleSub}>{sub}</Text>
      </View>
      <View style={[s.track, value && { backgroundColor: colors.goldFill }]}>
        <View style={[s.knob, value ? { left: 21, backgroundColor: colors.onGold } : { left: 3, backgroundColor: colors.textMuted }]} />
      </View>
    </Pressable>
  );
}

const useStyles = makeStyles((colors) => ({
  blocked: {
    marginBottom: 18,
    padding: 16,
    borderRadius: 16,
    backgroundColor: 'rgba(229,72,77,0.08)',
    borderWidth: 1,
    borderColor: colors.dangerBorder,
  },
  blockedHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  blockedTitle: { fontFamily: fonts.extrabold, fontSize: 15, color: colors.text },
  blockedBody: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 19, color: colors.dangerBody, paddingLeft: 28, paddingTop: 6 },
  settingsBtn: {
    marginLeft: 28,
    marginTop: 12,
    alignSelf: 'flex-start',
    height: 36,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
  settingsText: { fontFamily: fonts.extrabold, fontSize: 13, letterSpacing: 0.2, color: colors.text },
  divided: { borderTopWidth: 1, borderTopColor: colors.divider },
  toggleRow: { height: 68, flexDirection: 'row', alignItems: 'center', gap: 14 },
  toggleTitle: { fontFamily: fonts.extrabold, fontSize: 16, color: colors.text },
  toggleSub: { fontFamily: fonts.regular, fontSize: 13, color: colors.textCaption, paddingTop: 3 },
  track: { width: 46, height: 28, borderRadius: 14, backgroundColor: colors.border },
  knob: { position: 'absolute', top: 3, width: 22, height: 22, borderRadius: 11 },
  timeRow: { height: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingLeft: 14 },
  timeLeft: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  timeLabel: { fontFamily: fonts.regular, fontSize: 14, color: colors.textWarm },
  timeValue: { fontFamily: fonts.bold, fontSize: 14, color: colors.text },
}));

