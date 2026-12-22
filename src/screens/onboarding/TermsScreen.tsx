import { Linking, Pressable, ScrollView, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useStepBack } from './useStepBack';

import type { RootStackParamList } from '../../navigation/types';
import { fonts, radii, makeStyles, useTheme } from '../../theme';
import { FormError, PrimaryButton } from '../../components/ui';
import { GoldCheck, StepScreen, StepTitle, useOnboardingStyles } from '../../components/onboarding';
import { useOnboarding } from '../../state/onboarding';
import { useSession } from '../../state/session';
import { useSubmit } from '../../state/useSubmit';
import { ExternalLink } from '../../assets/icons';

type Props = NativeStackScreenProps<RootStackParamList, 'Terms'>;

// TODO: replace with the client's final URLs.
const TERMS_URL = 'https://athleteopcenter.com/terms';
const PRIVACY_URL = 'https://athleteopcenter.com/privacy';

const SECTIONS = [
  {
    title: '1. Your account',
    body: "You must be 14–18 to use AthleteOpCenter. You're responsible for keeping your login details private.",
  },
  {
    title: '2. Training guidance',
    body: 'Programs are generated from your sport, position, age and goals. Always warm up and stop if anything hurts.',
  },
  {
    title: '3. Your data',
    body: 'We store your profile, workouts and progress to personalise training. You can delete your account at any time.',
  },
  { title: '4. Subscription', body: 'Billing is handled by Apple or Google. Cancel anytime from Settings.' },
];

export default function TermsScreen({ navigation }: Props) {
  const { colors, scheme } = useTheme();
  const onboardingStyles = useOnboardingStyles();
  const s = useStyles();
  const back = useStepBack('Terms');
  const { state, update } = useOnboarding();
  const canContinue = state.acceptedTerms && state.acceptedPrivacy;
  const session = useSession();
  const { busy, error, submit } = useSubmit();

  // Records which versions of the documents the athlete accepted, and when.
  const accept = () =>
    submit(async () => {
      await session.acceptConsents();
      navigation.navigate('SportSelect');
    });

  return (
    <StepScreen
      step={2}
      onBack={back}
      footer={
        <>
          <FormError message={error} />
          <PrimaryButton label={busy ? 'Saving…' : 'Accept & continue'} loading={busy} disabled={!canContinue || busy} onPress={accept} />
        </>
      }
    >
      <StepTitle title="Before you start" subtitle="Please review and accept to continue." gap={18} />

      <View style={s.summary}>
        <View style={s.summaryHead}>
          <Text style={onboardingStyles.eyebrow}>Terms summary</Text>
        </View>
        <ScrollView nestedScrollEnabled indicatorStyle={scheme === 'dark' ? 'white' : 'black'} style={{ marginTop: 14 }} contentContainerStyle={{ paddingRight: 18 }}>
          {SECTIONS.map((sec, i) => (
            <View key={sec.title} style={{ paddingTop: i ? 14 : 0, paddingBottom: i === SECTIONS.length - 1 ? 14 : 0 }}>
              <Text style={s.secTitle}>{sec.title}</Text>
              <Text style={s.secBody}>{sec.body}</Text>
            </View>
          ))}
        </ScrollView>
        <LinearGradient colors={[colors.surfaceClear, colors.surface]} style={s.fade} pointerEvents="none" />
      </View>

      <View style={s.links}>
        <LinkRow label="Read full Terms of Service" url={TERMS_URL} />
        <LinkRow label="Read Privacy Policy" url={PRIVACY_URL} />
      </View>

      <View style={s.agree}>
        <AgreeRow checked={state.acceptedTerms} onPress={() => update({ acceptedTerms: !state.acceptedTerms })} label="I agree to the Terms of Service" />
        <View style={s.rule} />
        <AgreeRow
          checked={state.acceptedPrivacy}
          onPress={() => update({ acceptedPrivacy: !state.acceptedPrivacy })}
          label="I agree to the Privacy Policy"
        />
      </View>
    </StepScreen>
  );
}

function LinkRow({ label, url }: { label: string; url: string }) {
  const s = useStyles();
  return (
    <Pressable onPress={() => Linking.openURL(url)} style={s.linkRow} accessibilityRole="link">
      <Text style={s.linkText}>{label}</Text>
      <ExternalLink width={16} height={16} />
    </Pressable>
  );
}

function AgreeRow({ checked, onPress, label }: { checked: boolean; onPress: () => void; label: string }) {
  const s = useStyles();
  return (
    <Pressable onPress={onPress} style={s.agreeRow} accessibilityRole="checkbox" accessibilityState={{ checked }}>
      <GoldCheck checked={checked} />
      <Text style={s.agreeText}>{label}</Text>
    </Pressable>
  );
}

const useStyles = makeStyles((colors) => ({
  summary: {
    height: 282,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.divider,
    borderRadius: radii.card,
    paddingTop: 18,
    paddingLeft: 18,
    paddingRight: 16,
    overflow: 'hidden',
  },
  summaryHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  secTitle: { fontFamily: fonts.bold, fontSize: 14, color: colors.text },
  secBody: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 19, color: colors.textCaption, paddingTop: 4 },
  fade: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 60 },

  links: { paddingTop: 18, paddingBottom: 20, gap: 14 },
  linkRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  linkText: { fontFamily: fonts.bold, fontSize: 15, color: colors.gold },

  agree: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.divider,
    borderRadius: radii.card,
    paddingHorizontal: 16,
    paddingVertical: 4,
  },
  agreeRow: { height: 54, flexDirection: 'row', alignItems: 'center', gap: 14 },
  agreeText: { fontFamily: fonts.regular, fontSize: 15, color: colors.text },
  rule: { height: 1, backgroundColor: colors.divider },
}));
