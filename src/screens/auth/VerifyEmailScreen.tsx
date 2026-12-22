import { type ComponentRef, useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Animated, Pressable, Text, TextInput, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import type { RootStackParamList } from '../../navigation/types';
import { ApiError } from '../../api/client';
import { fonts, radii, makeStyles, useTheme } from '../../theme';
import { FormError, OutlineButton, Screen, Spacer, useUiStyles } from '../../components/ui';
import { errorMessage, useSession } from '../../state/session';
import { haptic } from '../../ux/feedback';
import { CheckLg, MailGold } from '../../assets/icons';

type Props = NativeStackScreenProps<RootStackParamList, 'VerifyEmail'>;

const LENGTH = 6;

/**
 * After an email sign-up (and once for older accounts that never confirmed):
 * the 6-digit code from the email. Six boxes over one hidden field, so typing,
 * pasting and the keyboard's "code from Mail/Messages" suggestion all work.
 */
export default function VerifyEmailScreen({ navigation }: Props) {
  const { colors } = useTheme();
  const ui = useUiStyles();
  const s = useStyles();
  const session = useSession();
  const [email, setEmail] = useState(session.me?.user.email ?? '');
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  /** The code can't work any more (expired or too many tries): only a new one helps. */
  const [needsNewCode, setNeedsNewCode] = useState(false);
  const [checking, setChecking] = useState(false);
  const [verified, setVerified] = useState(false);
  const [offline, setOffline] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [resendAt, setResendAt] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  const [sending, setSending] = useState(false);
  /** The server is in test mode (no email): the code is fixed. */
  const [testMode, setTestMode] = useState(false);
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  const [shake] = useState(() => new Animated.Value(0));

  // Ticks the "Resend in 0:42" countdown.
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(t);
  }, []);
  const resendIn = Math.max(0, Math.ceil((resendAt - now) / 1000));

  const requestCode = useCallback(
    async (resend: boolean) => {
      setSending(true);
      setOffline(false);
      try {
        const status = await session.sendEmailCode(resend);
        setEmail(status.email);
        setTestMode(!!status.testMode);
        setResendAt(Date.now() + status.resendInSeconds * 1000);
        if (resend) {
          haptic.success();
          setNote('New code sent. Check your inbox.');
          setError(null);
          setNeedsNewCode(false);
          setCode('');
          input.current?.focus();
        }
      } catch (e) {
        if (e instanceof ApiError && e.status === 0) setOffline(true);
        else if (e instanceof ApiError && e.errorCode === 'email_already_verified') session.retry();
        else if (e instanceof ApiError && e.errorCode === 'code_cooldown') setResendAt(Date.now() + Number(e.body?.retryAfter ?? 60) * 1000);
        else setError(errorMessage(e));
      } finally {
        setSending(false);
      }
    },
    [session],
  );

  // Opening the screen makes sure a code is on its way; the one sent at sign-up is kept if it still works.
  const asked = useRef(false);
  useEffect(() => {
    if (asked.current) return;
    asked.current = true;
    setTimeout(() => requestCode(false), 0);
  }, [requestCode]);

  const fail = (message: string) => {
    haptic.error();
    setError(message);
    setCode('');
    Animated.sequence(
      [10, -10, 8, -8, 4, 0].map((toValue) => Animated.timing(shake, { toValue, duration: 50, useNativeDriver: true })),
    ).start();
  };

  const submit = async (value: string) => {
    if (value.length !== LENGTH || checking) return;
    setChecking(true);
    setError(null);
    setNote(null);
    try {
      const next = await session.verifyEmail(value);
      haptic.success();
      setVerified(true);
      setTimeout(() => navigation.reset({ index: 0, routes: [{ name: next } as never] }), 600);
    } catch (e) {
      if (e instanceof ApiError && (e.errorCode === 'code_expired' || e.errorCode === 'code_attempts_exceeded')) setNeedsNewCode(true);
      fail(e instanceof ApiError && e.status === 0 ? "Can't reach the server. Check your connection and try again." : errorMessage(e));
    } finally {
      setChecking(false);
    }
  };

  const onChange = (text: string) => {
    const digits = text.replace(/\D/g, '').slice(0, LENGTH);
    setCode(digits);
    if (error && digits.length) setError(null);
    if (digits.length === LENGTH) submit(digits);
  };

  const useAnotherEmail = async () => {
    await session.signOut();
    navigation.reset({ index: 0, routes: [{ name: 'SignUp' }] });
  };

  return (
    <Screen>
      <Spacer h={40} />
      <View style={s.iconWrap}>{verified ? <CheckLg width={30} height={30} /> : <MailGold width={28} height={28} />}</View>
      <Spacer h={22} />
      <Text style={ui.h1}>{verified ? 'Email confirmed' : 'Check your email'}</Text>
      <Text style={[ui.lead, { paddingTop: 10 }]}>
        {verified ? (
          'Thanks! Setting up your account…'
        ) : (
          <>
            We sent a 6-digit code to <Text style={s.email}>{email || 'your email'}</Text>. Enter it below.
          </>
        )}
      </Text>
      <Spacer h={28} />

      <Animated.View style={[s.boxes, { transform: [{ translateX: shake }] }]}>
        {Array.from({ length: LENGTH }, (_, i) => {
          const active = !verified && i === Math.min(code.length, LENGTH - 1) && !checking;
          return (
            <View key={i} style={[s.box, active && s.boxActive, !!error && s.boxError, verified && s.boxDone]}>
              <Text style={s.digit}>{code[i] ?? ''}</Text>
            </View>
          );
        })}
        <TextInput
          ref={input}
          value={code}
          onChangeText={onChange}
          keyboardType="number-pad"
          textContentType="oneTimeCode"
          autoComplete="one-time-code"
          maxLength={LENGTH}
          autoFocus
          caretHidden
          editable={!checking && !verified && !needsNewCode}
          selectionColor="transparent"
          style={s.hiddenInput}
          accessibilityLabel="6-digit code from the email"
        />
      </Animated.View>

      <View style={s.status}>
        {checking ? <ActivityIndicator color={colors.gold} /> : null}
        {note && !error ? <Text style={s.note}>{note}</Text> : null}
      </View>
      {testMode && !verified ? (
        <View style={s.testBanner}>
          <Text style={s.testText}>Test mode: no email is sent. Enter 123456.</Text>
        </View>
      ) : null}
      <FormError message={error} />
      {offline ? <FormError message="You're offline. Connect to the internet to get your code." /> : null}

      {!verified ? (
        <>
          <OutlineButton
            label={sending ? 'Sending…' : resendIn > 0 ? `Resend code in ${Math.floor(resendIn / 60)}:${String(resendIn % 60).padStart(2, '0')}` : needsNewCode ? 'Send a new code' : 'Resend code'}
            height={48}
            tone={resendIn > 0 || sending ? 'muted' : needsNewCode ? 'gold' : 'default'}
            onPress={resendIn > 0 || sending ? undefined : () => requestCode(!offline)}
          />
          <Text style={s.hint}>The code works for 10 minutes. Can’t find it? Check your spam or promotions folder.</Text>
          <Pressable onPress={useAnotherEmail} hitSlop={8} style={({ pressed }) => [{ alignSelf: 'center', paddingTop: 22 }, pressed && { opacity: 0.6 }]}>
            <Text style={[ui.link, { fontSize: 14 }]}>Wrong email? Sign up again</Text>
          </Pressable>
        </>
      ) : null}
    </Screen>
  );
}

const useStyles = makeStyles((colors) => ({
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
  email: { fontFamily: fonts.bold, color: colors.text },
  boxes: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  box: {
    flex: 1,
    height: 58,
    borderRadius: radii.input,
    backgroundColor: colors.input,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boxActive: { borderColor: colors.gold, borderWidth: 2 },
  boxError: { borderColor: colors.danger },
  boxDone: { borderColor: colors.success },
  digit: { fontFamily: fonts.extrabold, fontSize: 24, color: colors.text, fontVariant: ['tabular-nums'] },
  // Covers the boxes so a tap focuses it and a long-press offers Paste; its own text is invisible.
  hiddenInput: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, color: 'transparent', backgroundColor: 'transparent', fontSize: 1 },
  status: { minHeight: 34, alignItems: 'center', justifyContent: 'center', paddingVertical: 8 },
  note: { fontFamily: fonts.semibold, fontSize: 13, color: colors.success },
  testBanner: {
    alignSelf: 'stretch',
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginBottom: 12,
    borderRadius: radii.md,
    backgroundColor: 'rgba(240,140,46,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(240,140,46,0.35)',
  },
  testText: { fontFamily: fonts.semibold, fontSize: 13, color: colors.textWarm, textAlign: 'center' },
  hint: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 19, color: colors.textDim, textAlign: 'center', paddingTop: 14 },
}));
