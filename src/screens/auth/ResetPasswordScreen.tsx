import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import type { RootStackParamList } from '../../navigation/types';
import { colors, fonts } from '../../theme';
import { Card, FormError, NavHeader, OutlineButton, PrimaryButton, RuleRow, Screen, Spacer, TextField, styles as ui } from '../../components/ui';
import { api } from '../../api/endpoints';
import { ApiError } from '../../api/client';
import { errorMessage } from '../../state/session';
import { passwordRules } from './passwordRules';
import { Lock, type IconComponent, CheckGreen, ClockRed } from '../../assets/icons';

type Props = NativeStackScreenProps<RootStackParamList, 'ResetPassword'>;

export default function ResetPasswordScreen({ navigation, route }: Props) {
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  // Opened from the reset email (athleteopcenter://reset-password?token=…).
  const token = route.params?.token;
  const [status, setStatus] = useState<'idle' | 'success' | 'expired'>(route.params?.expired || !token ? 'expired' : 'idle');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const rules = passwordRules(password);
  const toLogin = () => navigation.reset({ index: 0, routes: [{ name: 'Login' }] });

  const save = async () => {
    if (!token) return;
    if (password !== confirm) {
      setError('The passwords do not match.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await api.resetPassword(token, password);
      setStatus('success');
    } catch (e) {
      if (e instanceof ApiError && e.errorCode === 'reset_link_invalid') setStatus('expired');
      else setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen header={<NavHeader title="New password" variant="close" onBack={toLogin} />}>
      <Spacer h={24} />
      <Text style={ui.h1}>Create a new password</Text>
      <Spacer h={14} />
      <TextField
        label="New password"
        icon={Lock}
        placeholder="New password"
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
        label="Confirm new password"
        icon={Lock}
        placeholder="Re-enter password"
        value={confirm}
        onChangeText={setConfirm}
        secureTextEntry
        autoComplete="new-password"
        gap={20}
      />
      <FormError message={error} />
      <PrimaryButton
        label={busy ? 'Saving…' : 'Save new password'}
        loading={busy}
        disabled={busy || status !== 'idle' || !rules.length || !rules.mix || !confirm}
        onPress={save}
      />

      {status === 'success' ? (
        <>
          <Spacer h={20} />
          <StatusCard
            icon={CheckGreen}
            iconBg={colors.successTint}
            title="Password updated"
            body="Log in with your new password."
            action={<OutlineButton label="Go to Log in" height={44} onPress={toLogin} />}
          />
        </>
      ) : null}
      {status === 'expired' ? (
        <>
          <Spacer h={20} />
          <StatusCard
            danger
            icon={ClockRed}
            iconBg={colors.dangerTint}
            title="This link has expired"
            body="Request a fresh reset link."
            action={
              <OutlineButton label="Send a new link" height={44} tone="gold" onPress={() => navigation.navigate('ForgotPassword')} />
            }
          />
        </>
      ) : null}
    </Screen>
  );
}

function StatusCard({
  icon: Icon,
  iconBg,
  title,
  body,
  action,
  danger,
}: {
  icon: IconComponent;
  iconBg: string;
  title: string;
  body: string;
  action: React.ReactNode;
  danger?: boolean;
}) {
  return (
    <Card style={[{ padding: 18 }, danger && { borderColor: colors.dangerBorder }]}>
      <View style={s.row}>
        <View style={[s.badge, { backgroundColor: iconBg }]}>
          <Icon width={22} height={22} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={s.title}>{title}</Text>
          <Text style={s.body}>{body}</Text>
        </View>
      </View>
      <View style={{ paddingTop: 14 }}>{action}</View>
    </Card>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  badge: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: fonts.extrabold, fontSize: 16, color: colors.text },
  body: { fontFamily: fonts.regular, fontSize: 13, color: colors.textMuted, paddingTop: 2 },
});
