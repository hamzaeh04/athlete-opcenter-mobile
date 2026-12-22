import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import type { RootStackParamList } from '../../navigation/types';
import { fonts, makeStyles, useTheme } from '../../theme';
import { Checkbox, FormError, OrDivider, OutlineButton, PrimaryButton, Screen, Spacer, TextField, useUiStyles } from '../../components/ui';
import { errorMessage, useSession } from '../../state/session';
import { isAppleSignInAvailable } from '../../auth/social';
import { EMAIL_ERROR, isEmail } from './email';
import { Mail, Lock, Apple, Google } from '../../assets/icons';
import { AppMark } from '../../components/brand';

type Props = NativeStackScreenProps<RootStackParamList, 'Login'>;

export default function LoginScreen({ navigation }: Props) {
  const { colors } = useTheme();
  const ui = useUiStyles();
  const s = useStyles();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState<'password' | 'apple' | 'google' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [emailError, setEmailError] = useState<string>();
  const [appleAvailable, setAppleAvailable] = useState(false);
  const session = useSession();

  useEffect(() => {
    isAppleSignInAvailable().then(setAppleAvailable);
  }, []);

  // Any sign-in: on success, go where the account belongs (onboarding step or Main).
  const run = async (kind: 'password' | 'apple' | 'google', signIn: () => Promise<keyof RootStackParamList | null>) => {
    setBusy(kind);
    setError(null);
    try {
      const route = await signIn();
      if (route) navigation.reset({ index: 0, routes: [{ name: route } as never] });
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(null);
    }
  };

  const logIn = () => {
    if (!email.trim() || !password) {
      setError('Enter your email and password.');
      return;
    }
    if (!isEmail(email)) {
      setEmailError(EMAIL_ERROR);
      return;
    }
    run('password', () => session.signIn(email, password));
  };

  return (
    <Screen>
      <View style={s.hero}>
        <AppMark />
        <Spacer h={22} />
        <Text style={s.wordmark}>
          Athlete<Text style={{ color: colors.gold }}>OpCenter</Text>
        </Text>
        <Text style={s.tagline}>YOUR TRAINING COMMAND CENTER</Text>
      </View>
      <Spacer h={30} />

      <TextField
        label="Email"
        icon={Mail}
        placeholder="you@example.com"
        testID="login-email"
        value={email}
        onChangeText={(v) => {
          setEmail(v);
          setError(null);
          if (emailError && isEmail(v)) setEmailError(undefined);
        }}
        onBlur={() => setEmailError(email.trim() && !isEmail(email) ? EMAIL_ERROR : undefined)}
        error={emailError}
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
      />
      <TextField
        label="Password"
        icon={Lock}
        placeholder="Password"
        testID="login-password"
        value={password}
        onChangeText={(v) => {
          setPassword(v);
          setError(null);
        }}
        onSubmitEditing={logIn}
        returnKeyType="go"
        secureTextEntry
        revealable
        revealed={showPassword}
        onToggleReveal={() => setShowPassword((v) => !v)}
        autoComplete="password"
        gap={14}
      />

      <View style={s.row}>
        <Checkbox checked={showPassword} onPress={() => setShowPassword((v) => !v)} label="Show password" />
        <Pressable onPress={() => navigation.navigate('ForgotPassword')} hitSlop={8}>
          <Text style={[ui.link, { fontSize: 14 }]}>Forgot password?</Text>
        </Pressable>
      </View>

      <FormError message={error} />
      <PrimaryButton label={busy === 'password' ? 'Logging in…' : 'Log in'} loading={busy === 'password'} disabled={busy !== null} onPress={logIn} />
      <Spacer h={20} />
      <OrDivider />
      <Spacer h={20} />
      {appleAvailable ? (
        <>
          <OutlineButton
            label={busy === 'apple' ? 'Connecting to Apple…' : 'Continue with Apple'}
            icon={Apple}
            onPress={busy ? undefined : () => run('apple', session.signInWithApple)}
          />
          <Spacer h={12} />
        </>
      ) : null}
      <OutlineButton
        label={busy === 'google' ? 'Connecting to Google…' : 'Continue with Google'}
        icon={Google}
        onPress={busy ? undefined : () => run('google', session.signInWithGoogle)}
      />

      <Pressable onPress={() => navigation.navigate('SignUp')} style={s.footer}>
        <Text style={s.footerText}>
          New here? <Text style={ui.link}>Create account</Text>
        </Text>
      </Pressable>
    </Screen>
  );
}

const useStyles = makeStyles((colors) => ({
  hero: { alignItems: 'center', paddingTop: 36 },
  wordmark: { fontFamily: fonts.black, fontSize: 30, letterSpacing: -0.8, color: colors.text },
  tagline: { fontFamily: fonts.bold, fontSize: 12, letterSpacing: 3, color: colors.textMuted, paddingTop: 8 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingBottom: 22 },
  footer: { alignItems: 'center', paddingTop: 22 },
  footerText: { fontFamily: fonts.regular, fontSize: 15, color: colors.textMuted },
}));
