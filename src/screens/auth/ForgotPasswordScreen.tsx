import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import { EMAIL_ERROR, isEmail } from './email';
import type { RootStackParamList } from '../../navigation/types';
import { fonts, makeStyles } from '../../theme';
import { Card, FormError, NavHeader, OutlineButton, PrimaryButton, Screen, Spacer, TextField, useUiStyles } from '../../components/ui';
import { errorMessage, useSession } from '../../state/session';
import { Mail, MailGold, ClockSm as Clock } from '../../assets/icons';

type Props = NativeStackScreenProps<RootStackParamList, 'ForgotPassword'>;

const RESEND_SECONDS = 45;

export default function ForgotPasswordScreen({ navigation }: Props) {
  const ui = useUiStyles();
  const s = useStyles();
  const session = useSession();
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [busy, setBusy] = useState(false);
  const [emailError, setEmailError] = useState<string>();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  // Firebase is asked the same way whether or not the email has an account, so the
  // screen never tells anyone which addresses are registered.
  const send = async () => {
    if (!isEmail(email)) {
      setEmailError(EMAIL_ERROR);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await session.sendPasswordReset(email);
      setSent(true);
      setCooldown(RESEND_SECONDS);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const mm = Math.floor(cooldown / 60);
  const ss = String(cooldown % 60).padStart(2, '0');

  return (
    <Screen header={<NavHeader title="Forgot password" onBack={navigation.goBack} />}>
      <Spacer h={26} />
      <Text style={ui.h1}>Reset your password</Text>
      <Text style={[ui.lead, { paddingTop: 10, paddingBottom: 24 }]}>
        Enter the email you signed up with and we’ll send you a reset link.
      </Text>
      <TextField
        label="Email"
        icon={Mail}
        placeholder="you@example.com"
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
        gap={20}
      />
      <FormError message={error} />
      <PrimaryButton label={busy ? 'Sending…' : 'Send reset link'} loading={busy} disabled={busy} onPress={send} />

      {sent ? (
        <>
          <Spacer h={34} />
          <Card style={s.card}>
            <View style={s.iconWrap}>
              <MailGold width={28} height={28} />
            </View>
            <Text style={s.title}>Check your email</Text>
            <Text style={s.body}>
              If an account exists for this email, a reset link is on its way. Open it, choose a new password, then log in here.
            </Text>
            <View style={{ paddingTop: 18, width: '100%' }}>
              <OutlineButton
                label={cooldown > 0 ? `Resend link (available in ${mm}:${ss})` : 'Resend link'}
                icon={Clock}
                iconSize={16}
                height={44}
                tone={cooldown > 0 ? 'muted' : 'default'}
                onPress={cooldown > 0 ? undefined : send}
              />
            </View>
            <Pressable onPress={() => navigation.navigate('Login')} style={{ paddingTop: 16 }} hitSlop={8}>
              <Text style={[ui.link, { fontSize: 15 }]}>Back to Log in</Text>
            </Pressable>
          </Card>
        </>
      ) : null}
    </Screen>
  );
}

const useStyles = makeStyles((colors) => ({
  card: { alignItems: 'center', paddingHorizontal: 22, paddingVertical: 26 },
  iconWrap: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.goldTint,
    borderWidth: 1,
    borderColor: colors.goldBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { fontFamily: fonts.extrabold, fontSize: 19, color: colors.text, textAlign: 'center', paddingTop: 16 },
  body: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 21, color: colors.textMuted, textAlign: 'center', paddingTop: 8 },
}));
