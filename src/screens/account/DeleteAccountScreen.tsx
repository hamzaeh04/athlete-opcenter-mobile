import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import type { RootStackParamList } from '../../navigation/types';
import { colors, fonts } from '../../theme';
import { OutlineButton, TextField } from '../../components/ui';
import { AppScreen } from '../../components/app';
import { useAccount } from '../../state/account';
import { Lock, TrashLg, WarningOrange, XRed } from '../../assets/icons';

type Props = NativeStackScreenProps<RootStackParamList, 'DeleteAccount'>;

const LOSES = ['Profile and training program', 'Workout logs, PRs and sport metrics', 'Calendar events and nutrition logs'];

export default function DeleteAccountScreen({ navigation }: Props) {
  const { scheduleDeletion } = useAccount();
  const [password, setPassword] = useState('');
  const canDelete = password.length > 0;

  const confirm = () => {
    // TODO: verify the password with the auth service before scheduling deletion.
    scheduleDeletion();
    navigation.reset({ index: 0, routes: [{ name: 'DeletionScheduled' }] });
  };

  return (
    <AppScreen
      title="Delete account"
      onBack={navigation.goBack}
      bodyStyle={{ paddingHorizontal: 24, paddingTop: 20 }}
      footer={
        <>
          <Pressable
            onPress={canDelete ? confirm : undefined}
            style={({ pressed }) => [s.delete, !canDelete && { opacity: 0.5 }, pressed && { opacity: 0.85 }]}
            accessibilityState={{ disabled: !canDelete }}
          >
            <Text style={s.deleteText}>Delete my account</Text>
          </Pressable>
          <View style={{ height: 10 }} />
          <OutlineButton label="Cancel" onPress={navigation.goBack} />
        </>
      }
    >
      <View style={s.icon}>
        <TrashLg width={26} height={26} />
      </View>
      <Text style={s.h1}>Delete your account?</Text>
      <Text style={s.lead}>
        Your account will be deactivated now and permanently deleted after <Text style={{ fontFamily: fonts.bold, color: colors.text }}>30 days</Text>,
        including:
      </Text>
      {LOSES.map((l) => (
        <View key={l} style={s.lose}>
          <XRed width={15} height={15} />
          <Text style={s.loseText}>{l}</Text>
        </View>
      ))}

      <Pressable style={s.warn} onPress={() => navigation.navigate('Subscription')}>
        <View style={s.warnHead}>
          <WarningOrange width={18} height={18} />
          <Text style={s.warnTitle}>Your subscription is not cancelled automatically.</Text>
        </View>
        <Text style={s.warnBody}>Cancel it in the App Store / Google Play to stop billing.</Text>
        <Text style={s.warnLink}>Manage subscription</Text>
      </Pressable>

      <TextField
        label="Enter your password to confirm"
        icon={Lock}
        placeholder="Password"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        revealable
        autoComplete="current-password"
        gap={8}
      />
      <Text style={s.note}>Social-login accounts re-authenticate with Apple / Google instead.</Text>
    </AppScreen>
  );
}

const s = StyleSheet.create({
  icon: { width: 56, height: 56, borderRadius: 16, backgroundColor: colors.dangerTint, alignItems: 'center', justifyContent: 'center', marginBottom: 14 },
  h1: { fontFamily: fonts.extrabold, fontSize: 30, lineHeight: 36, letterSpacing: -0.6, color: colors.text },
  lead: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 21, color: colors.textMuted, paddingTop: 8, paddingBottom: 12 },
  lose: { height: 30, flexDirection: 'row', alignItems: 'center', gap: 10 },
  loseText: { fontFamily: fonts.regular, fontSize: 15, color: colors.text },
  warn: {
    marginVertical: 16,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 16,
    backgroundColor: 'rgba(240,140,46,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(240,140,46,0.35)',
  },
  warnHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  warnTitle: { flex: 1, fontFamily: fonts.extrabold, fontSize: 14, color: colors.text },
  warnBody: { fontFamily: fonts.regular, fontSize: 13, color: '#c8b8a8', paddingLeft: 28, paddingTop: 5 },
  warnLink: { fontFamily: fonts.bold, fontSize: 14, color: colors.gold, paddingLeft: 28, paddingTop: 8 },
  note: { fontFamily: fonts.regular, fontSize: 12, color: colors.textHint },
  delete: {
    height: 56,
    borderRadius: 16,
    backgroundColor: colors.danger,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.danger,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
  },
  deleteText: { fontFamily: fonts.extrabold, fontSize: 16, letterSpacing: 0.2, color: '#ffffff' },
});
