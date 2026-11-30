import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import type { RootStackParamList } from '../../navigation/types';
import { colors, fonts } from '../../theme';
import { Checkbox, OrDivider, OutlineButton, PrimaryButton, Screen, Spacer, TextField, styles as ui } from '../../components/ui';
import { LogoMark, Mail, Lock, Apple, Google } from '../../assets/icons';

type Props = NativeStackScreenProps<RootStackParamList, 'Login'>;

export default function LoginScreen({ navigation }: Props) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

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
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
      />
      <TextField
        label="Password"
        icon={Lock}
        placeholder="Password"
        value={password}
        onChangeText={setPassword}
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

      <PrimaryButton label="Log in" onPress={() => navigation.reset({ index: 0, routes: [{ name: 'Main' }] })} />
      <Spacer h={20} />
      <OrDivider />
      <Spacer h={20} />
      <OutlineButton label="Continue with Apple" icon={Apple} onPress={() => navigation.navigate('Terms')} />
      <Spacer h={12} />
      <OutlineButton label="Continue with Google" icon={Google} onPress={() => navigation.navigate('Terms')} />

      <Pressable onPress={() => navigation.navigate('SignUp')} style={s.footer}>
        <Text style={s.footerText}>
          New here? <Text style={ui.link}>Create account</Text>
        </Text>
      </Pressable>
    </Screen>
  );
}

function AppMark() {
  return (
    <View style={s.markShadow}>
      <LinearGradient colors={['#0f0f18', colors.bg]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.mark}>
        <LogoMark width={104} height={104} style={StyleSheet.absoluteFill} />
        <Text style={[s.markSmall, { top: 11.3, fontFamily: fonts.black, fontSize: 11.3, letterSpacing: 1.7, opacity: 0.8 }]}>
          ATHLETE
        </Text>
        <Text style={[s.markSmall, { top: 34.69, fontFamily: fonts.black, fontSize: 31.2, lineHeight: 31.2 }]}>A</Text>
        <Text style={[s.markSmall, { top: 84.89, fontFamily: fonts.extrabold, fontSize: 10.4, letterSpacing: 1.3 }]}>
          OPCENTER
        </Text>
      </LinearGradient>
    </View>
  );
}

const s = StyleSheet.create({
  hero: { alignItems: 'center', paddingTop: 36 },
  // shadow: 0 12px 36px rgba(212,160,23,0.18)
  markShadow: {
    borderRadius: 21,
    shadowColor: colors.gold,
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.18,
    shadowRadius: 36,
    elevation: 10,
  },
  mark: {
    width: 104,
    height: 104,
    borderRadius: 21,
    borderWidth: 1,
    borderColor: colors.goldBorder,
    overflow: 'hidden',
  },
  markSmall: { position: 'absolute', left: 0, width: 102, textAlign: 'center', color: colors.gold },
  wordmark: { fontFamily: fonts.black, fontSize: 30, letterSpacing: -0.8, color: colors.text },
  tagline: { fontFamily: fonts.bold, fontSize: 12, letterSpacing: 3, color: colors.textMuted, paddingTop: 8 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingBottom: 22 },
  footer: { alignItems: 'center', paddingTop: 22 },
  footerText: { fontFamily: fonts.regular, fontSize: 15, color: colors.textMuted },
});
