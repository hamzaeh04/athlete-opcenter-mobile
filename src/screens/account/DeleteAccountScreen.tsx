import { useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { EmailAuthProvider, GoogleAuthProvider, OAuthProvider, reauthenticateWithCredential } from 'firebase/auth';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import type { RootStackParamList } from '../../navigation/types';
import { fonts, makeStyles, useTheme } from '../../theme';
import { OutlineButton, TextField } from '../../components/ui';
import { AppScreen } from '../../components/app';
import { auth } from '../../auth/firebase';
import { authError } from '../../auth/errors';
import { appleCredential, googleIdToken } from '../../auth/social';
import { errorMessage } from '../../state/session';
import { useAccount } from '../../state/account';
import { Lock, TrashLg, WarningOrange, XRed } from '../../assets/icons';

type Props = NativeStackScreenProps<RootStackParamList, 'DeleteAccount'>;

const LOSES = ['Profile and training program', 'Workout logs, PRs and sport metrics', 'Calendar events and nutrition logs'];

/** How this account signs in, from Firebase: decides how it proves itself before deleting. */
function signInMethod(): 'password' | 'apple.com' | 'google.com' {
  const ids = auth.currentUser?.providerData.map((p) => p.providerId) ?? [];
  if (ids.includes('password')) return 'password';
  if (ids.includes('apple.com')) return 'apple.com';
  return 'google.com';
}

export default function DeleteAccountScreen({ navigation }: Props) {
  const { colors } = useTheme();
  const s = useStyles();
  const { scheduleDeletion, state } = useAccount();
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const method = signInMethod();
  const canDelete = !busy && (method !== 'password' || password.length > 0);

  /** A fresh sign-in, so the API accepts the request (a stolen phone with an old session can't erase the account). */
  const reauthenticate = async (): Promise<boolean> => {
    const user = auth.currentUser;
    if (!user) throw new Error('You are signed out. Log in again to delete your account.');
    if (method === 'password') {
      await reauthenticateWithCredential(user, EmailAuthProvider.credential(state.email, password));
      return true;
    }
    if (method === 'apple.com') {
      const credential = await appleCredential();
      if (!credential) return false;
      await reauthenticateWithCredential(user, new OAuthProvider('apple.com').credential({ idToken: credential.idToken, rawNonce: credential.rawNonce }));
      return true;
    }
    const idToken = await googleIdToken();
    if (!idToken) return false;
    await reauthenticateWithCredential(user, GoogleAuthProvider.credential(idToken));
    return true;
  };

  const confirm = async () => {
    if (!canDelete) return;
    setBusy(true);
    setError(null);
    try {
      if (!(await reauthenticate())) return;
      await scheduleDeletion();
      navigation.reset({ index: 0, routes: [{ name: 'DeletionScheduled' }] });
    } catch (e) {
      const code = (e as { code?: string } | null)?.code;
      // This screen only asks for the password, so the generic "email and password" message would mislead.
      if (code === 'auth/wrong-password' || code === 'auth/invalid-credential') setError('That password isn’t right. Try again.');
      else setError(errorMessage(authError(e)));
    } finally {
      setBusy(false);
    }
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
            {busy ? <ActivityIndicator color="#ffffff" /> : <Text style={s.deleteText}>Delete my account</Text>}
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

      {state.status !== 'none' ? (
        <Pressable style={s.warn} onPress={() => navigation.navigate('Subscription')}>
          <View style={s.warnHead}>
            <WarningOrange width={18} height={18} />
            <Text style={s.warnTitle}>Your subscription is not cancelled automatically.</Text>
          </View>
          <Text style={s.warnBody}>Cancel it in the App Store / Google Play to stop billing.</Text>
          <Text style={s.warnLink}>Manage subscription</Text>
        </Pressable>
      ) : (
        <View style={{ height: 16 }} />
      )}

      {method === 'password' ? (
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
      ) : (
        <Text style={s.note}>You’ll be asked to sign in with {method === 'apple.com' ? 'Apple' : 'Google'} again to confirm.</Text>
      )}
      {error ? <Text style={s.error}>{error}</Text> : null}
    </AppScreen>
  );
}

const useStyles = makeStyles((colors) => ({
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
  warnBody: { fontFamily: fonts.regular, fontSize: 13, color: colors.warningBody, paddingLeft: 28, paddingTop: 5 },
  warnLink: { fontFamily: fonts.bold, fontSize: 14, color: colors.gold, paddingLeft: 28, paddingTop: 8 },
  note: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 19, color: colors.textMuted },
  error: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 18, color: colors.dangerText, paddingTop: 10 },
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
}));
