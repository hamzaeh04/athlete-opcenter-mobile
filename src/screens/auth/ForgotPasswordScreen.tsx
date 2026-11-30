import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import type { RootStackParamList } from '../../navigation/types';
import { colors, fonts } from '../../theme';
import { Card, NavHeader, OutlineButton, PrimaryButton, Screen, Spacer, TextField, styles as ui } from '../../components/ui';
import { Mail, MailGold, ClockSm as Clock } from '../../assets/icons';

type Props = NativeStackScreenProps<RootStackParamList, 'ForgotPassword'>;

const RESEND_SECONDS = 45;

export default function ForgotPasswordScreen({ navigation }: Props) {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const send = () => {
    setSent(true);
    setCooldown(RESEND_SECONDS);
  };

  const mm = Math.floor(cooldown / 60);
  const ss = String(cooldown % 60).padStart(2, '0');

  return (
    <Screen header={<NavHeader title="Forgot password" onBack={navigation.goBack} />}>
      <Spacer h={26} />
      <Text style={ui.h1}>Reset your password</Text>
      <Text style={[ui.lead, { paddingTop: 10, paddingBottom: 24 }]}>
        Enter the email you signed up with and we'll send you a reset link.
      </Text>
      <TextField
        label="Email"
        icon={Mail}
        placeholder="you@example.com"
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        gap={20}
      />
      <PrimaryButton label="Send reset link" onPress={send} />

      {sent ? (
        <>
          <Spacer h={34} />
          <Card style={s.card}>
            <View style={s.iconWrap}>
              <MailGold width={28} height={28} />
            </View>
            <Text style={s.title}>Check your email</Text>
            <Text style={s.body}>
              If an account exists for this email, a reset link is on its way. The link expires after [X] hours.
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
          {/* Stand-in for the emailed deep link until the auth backend is wired up. */}
          <Pressable onPress={() => navigation.navigate('ResetPassword')} style={{ paddingTop: 16, alignItems: 'center' }}>
            <Text style={s.devLink}>Open reset link</Text>
          </Pressable>
        </>
      ) : null}
    </Screen>
  );
}

const s = StyleSheet.create({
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
  devLink: { fontFamily: fonts.regular, fontSize: 13, color: colors.textDim },
});
