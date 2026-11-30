import { useState } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import type { RootStackParamList } from '../../navigation/types';
import { colors, fonts } from '../../theme';
import { NavHeader, OrDivider, OutlineButton, PrimaryButton, RuleRow, Screen, Spacer, TextField, styles as ui } from '../../components/ui';
import { passwordRules } from './passwordRules';
import { Mail, Lock, Apple, Google } from '../../assets/icons';

type Props = NativeStackScreenProps<RootStackParamList, 'SignUp'>;

export default function SignUpScreen({ navigation }: Props) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [emailError, setEmailError] = useState<string>();
  const rules = passwordRules(password);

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
          setEmailError(undefined);
        }}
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
        onChangeText={setConfirm}
        secureTextEntry
        autoComplete="new-password"
        gap={22}
      />

      <PrimaryButton label="Create account" onPress={() => navigation.navigate('Terms')} />
      <Spacer h={18} />
      <OrDivider />
      <Spacer h={18} />
      <OutlineButton label="Sign up with Apple" icon={Apple} onPress={() => navigation.navigate('Terms')} />
      <Spacer h={12} />
      <OutlineButton label="Sign up with Google" icon={Google} onPress={() => navigation.navigate('Terms')} />

      <Pressable onPress={() => navigation.navigate('Login')} style={s.footer}>
        <Text style={s.footerText}>
          Already have an account? <Text style={ui.link}>Log in</Text>
        </Text>
      </Pressable>
    </Screen>
  );
}

const s = StyleSheet.create({
  footer: { alignItems: 'center', paddingTop: 20 },
  footerText: { fontFamily: fonts.regular, fontSize: 15, color: colors.textMuted },
});
