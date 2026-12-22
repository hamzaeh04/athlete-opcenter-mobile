import { useEffect, useState } from 'react';
import { Pressable, Text } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import type { RootStackParamList } from '../../navigation/types';
import { fonts, makeStyles } from '../../theme';
import { FormError, NavHeader, OrDivider, OutlineButton, PrimaryButton, RuleRow, Screen, Spacer, TextField, useUiStyles } from '../../components/ui';
import { passwordRules } from './passwordRules';
import { Mail, Lock, Apple, Google } from '../../assets/icons';
import { errorMessage, useSession } from '../../state/session';
import { isAppleSignInAvailable } from '../../auth/social';
import { ApiError } from '../../api/client';
import { EMAIL_ERROR, isEmail } from './email';

type Props = NativeStackScreenProps<RootStackParamList, 'SignUp'>;

export default function SignUpScreen({ navigation }: Props) {
  const ui = useUiStyles();
  const s = useStyles();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [emailError, setEmailError] = useState<string>();
  const [confirmError, setConfirmError] = useState<string>();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<'password' | 'apple' | 'google' | null>(null);
  const [appleAvailable, setAppleAvailable] = useState(false);
  const rules = passwordRules(password);
  const session = useSession();

  useEffect(() => {
    isAppleSignInAvailable().then(setAppleAvailable);
  }, []);

  const run = async (kind: 'password' | 'apple' | 'google', signUp: () => Promise<keyof RootStackParamList | null>) => {
    setBusy(kind);
    setError(null);
    try {
      const route = await signUp();
      if (route) navigation.reset({ index: 0, routes: [{ name: route } as never] });
    } catch (e) {
      if (e instanceof ApiError && e.status === 409 && kind === 'password') setEmailError('An account with this email already exists. Log in instead.');
      else setError(errorMessage(e));
    } finally {
      setBusy(null);
    }
  };

  const create = () => {
    const badEmail = !isEmail(email);
    const mismatch = password !== confirm;
    setEmailError(badEmail ? EMAIL_ERROR : undefined);
    setConfirmError(mismatch ? 'The passwords do not match.' : undefined);
    if (badEmail || mismatch || !rules.length || !rules.mix) return;
    run('password', () => session.signUp(email.trim(), password));
  };

  return (
    <Screen header={<NavHeader title="Create account" onBack={navigation.goBack} />}>
      <Spacer h={22} />
      <TextField
        label="Email"
        icon={Mail}
        placeholder="you@example.com"
        value={email}
        onChangeText={(v) => {
          setEmail(v);
          // Once flagged, the message goes away as soon as the address is fixed.
          if (emailError && isEmail(v)) setEmailError(undefined);
        }}
        // Checked when leaving the field, not only on "Create account".
        onBlur={() => setEmailError(email.trim() && !isEmail(email) ? EMAIL_ERROR : undefined)}
        error={emailError}
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
      />
      <TextField
        label="Password"
        icon={Lock}
        placeholder="Create a password"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        revealable
        autoComplete="new-password"
        gap={12}
      />
      <RuleRow met={rules.length} label="At least 8 characters" />
      <RuleRow met={rules.mix} label="Contains a letter and a number" />
      <Spacer h={10} />
      <TextField
        label="Confirm password"
        icon={Lock}
        placeholder="Re-enter password"
        value={confirm}
        onChangeText={(v) => {
          setConfirm(v);
          setConfirmError(undefined);
        }}
        error={confirmError}
        secureTextEntry
        revealable
        autoComplete="new-password"
        gap={22}
      />

      <FormError message={error} />
      <PrimaryButton
        label={busy === 'password' ? 'Creating account…' : 'Create account'}
        loading={busy === 'password'}
        disabled={busy !== null || !rules.length || !rules.mix || !confirm}
        onPress={create}
      />
      <Spacer h={18} />
      <OrDivider />
      <Spacer h={18} />
      {appleAvailable ? (
        <>
          <OutlineButton
            label={busy === 'apple' ? 'Connecting to Apple…' : 'Sign up with Apple'}
            icon={Apple}
            onPress={busy ? undefined : () => run('apple', session.signInWithApple)}
          />
          <Spacer h={12} />
        </>
      ) : null}
      <OutlineButton
        label={busy === 'google' ? 'Connecting to Google…' : 'Sign up with Google'}
        icon={Google}
        onPress={busy ? undefined : () => run('google', session.signInWithGoogle)}
      />

      <Pressable onPress={() => navigation.navigate('Login')} style={s.footer}>
        <Text style={s.footerText}>
          Already have an account? <Text style={ui.link}>Log in</Text>
        </Text>
      </Pressable>
    </Screen>
  );
}

const useStyles = makeStyles((colors) => ({
  footer: { alignItems: 'center', paddingTop: 20 },
  footerText: { fontFamily: fonts.regular, fontSize: 15, color: colors.textMuted },
}));
