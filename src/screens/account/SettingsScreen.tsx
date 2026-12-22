import { Alert, Linking, Pressable, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Constants from 'expo-constants';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import type { RootStackParamList } from '../../navigation/types';
import { fonts, goldDiagonal, makeStyles, useTheme, type ThemePreference } from '../../theme';
import { AppScreen, Card, GlowCard } from '../../components/app';
import { Badge, Segmented } from '../../components/onboarding';
import { SPORTS, useOnboarding } from '../../state/onboarding';
import { useAccount } from '../../state/account';
import { useSession } from '../../state/session';
import { useTraining } from '../../state/training';
import { formatHeight, formatWeight, parseHeight, parseWeight } from '../../state/units';
import type { IconComponent } from '../../assets/icons';
import { SetBell, SetChevron, SetCrown, SetDoc, SetLogout, SetRuler, SetShield, SetTrash, SetUser, SunGold } from '../../assets/icons';

type Props = NativeStackScreenProps<RootStackParamList, 'Settings'>;

// TODO: replace with the client's final URLs (also used on the Terms screen).
const TERMS_URL = 'https://athleteopcenter.com/terms';
const PRIVACY_URL = 'https://athleteopcenter.com/privacy';

const THEMES: { value: ThemePreference; label: string }[] = [
  { value: 'dark', label: 'Dark' },
  { value: 'light', label: 'Light' },
  { value: 'system', label: 'System' },
];

const SHORT_POSITION: Record<string, string> = { Midfielder: 'Mid', Defender: 'Def', Forward: 'Fwd' };

export default function SettingsScreen({ navigation }: Props) {
  const s = useStyles();
  const { state: profile, update } = useOnboarding();
  const { state: account } = useAccount();
  const { preference, setPreference } = useTheme();
  const session = useSession();
  const email = session.me?.user.email ?? '';
  const { pending } = useTraining();

  const signOutNow = async () => {
    await session.signOut();
    navigation.reset({ index: 0, routes: [{ name: 'Login' }] });
  };

  const logOut = () => {
    if (!pending) {
      signOutNow();
      return;
    }
    // Unsent work stays on this phone, filed under this account, and goes out at the next sign-in.
    Alert.alert(
      'Some workouts haven’t synced',
      `${pending} change(s) from your workouts are still on this phone. They’ll sync the next time you log in here. Log out anyway?`,
      [
        { text: 'Stay logged in', style: 'cancel' },
        { text: 'Log out', style: 'destructive', onPress: signOutNow },
      ],
    );
  };

  // Units are a display preference: values stay in inches and pounds on the server.
  const toggleUnits = () => {
    const units = profile.units === 'imperial' ? 'metric' : 'imperial';
    const heightIn = parseHeight(profile.height, profile.units);
    const weightLb = parseWeight(profile.weight, profile.units);
    update({
      units,
      height: heightIn != null ? formatHeight(heightIn, units) : profile.height,
      weight: weightLb != null ? formatWeight(weightLb, units) : profile.weight,
    });
    session.updateProfile({ units }).catch(() => update({ units: profile.units, height: profile.height, weight: profile.weight }));
  };
  const name = profile.name.trim() || 'Athlete';
  const initials = name
    .split(/\s+/)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
  const notifOn = [account.notifications.workout, account.notifications.gameDay, account.notifications.calendar, account.notifications.threeRM].filter(Boolean)
    .length;
  const statusLabel =
    account.status === 'active'
      ? `${account.plan === 'annual' ? 'Annual' : account.plan === 'monthly' ? 'Monthly' : 'Pro'} · Active`
      : account.status === 'cancelled'
        ? 'Cancelled'
        : account.status === 'grace'
          ? 'Billing issue'
          : 'Not subscribed';

  return (
    <AppScreen title="Settings" onBack={navigation.goBack} bodyStyle={{ paddingTop: 16 }}>
      <Pressable onPress={() => navigation.navigate('EditProfile')}>
        <GlowCard style={s.profile}>
          <LinearGradient {...goldDiagonal} style={s.avatar}>
            <Text style={s.avatarText}>{initials}</Text>
          </LinearGradient>
          <View style={{ flex: 1 }}>
            <Text style={s.name}>{name}</Text>
            <Text style={s.email}>{email}</Text>
            <View style={s.badges}>
              {profile.sports.map((id) => (
                <Badge
                  key={id}
                  tone="gold"
                  label={`${SPORTS[id].name} · ${SHORT_POSITION[profile.positions[id] ?? ''] ?? profile.positions[id] ?? '—'}`}
                />
              ))}
            </View>
          </View>
        </GlowCard>
      </Pressable>

      <Section title="Profile">
        <Row icon={SetUser} label="Edit profile" onPress={() => navigation.navigate('EditProfile')} />
      </Section>

      <Section title="Preferences">
        <Row icon={SetBell} label="Notifications" value={`${notifOn} on`} onPress={() => navigation.navigate('Notifications')} />
        <Row
          icon={SetRuler}
          label="Units"
          value={profile.units === 'imperial' ? 'ft / lb' : 'cm / kg'}
          onPress={toggleUnits}
          divided
        />
        <View style={[s.row, s.divided]}>
          <View style={s.rowIcon}>
            <SunGold width={17} height={17} />
          </View>
          <Text style={s.rowLabel}>Appearance</Text>
        </View>
        <Segmented options={THEMES} value={preference} onChange={setPreference} compact style={s.themes} />
      </Section>

      <Section title="Subscription">
        <Row
          icon={SetCrown}
          label="Manage subscription"
          wrap
          badge={<StatusBadge label={statusLabel} ok={account.status === 'active'} />}
          onPress={() => navigation.navigate('Subscription')}
        />
      </Section>

      <Section title="Legal">
        <Row icon={SetDoc} label="Terms of Service" onPress={() => Linking.openURL(TERMS_URL)} />
        <Row icon={SetShield} label="Privacy Policy" onPress={() => Linking.openURL(PRIVACY_URL)} divided />
      </Section>

      <Section title="Account">
        <Row icon={SetLogout} label="Log out" chevron={false} onPress={logOut} />
        <Row icon={SetTrash} label="Delete account" danger onPress={() => navigation.navigate('DeleteAccount')} divided />
      </Section>

      <Text style={s.version}>AthleteOpCenter · Version {Constants.expoConfig?.version ?? '1.0.0'}</Text>
    </AppScreen>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  const s = useStyles();
  return (
    <>
      <Text style={s.section}>{title}</Text>
      <Card style={{ paddingHorizontal: 14 }}>{children}</Card>
    </>
  );
}

function StatusBadge({ label, ok }: { label: string; ok: boolean }) {
  const { colors } = useTheme();
  const s = useStyles();
  return (
    <View style={[s.status, !ok && { backgroundColor: colors.chip }]}>
      <Text style={[s.statusText, !ok && { color: colors.textMuted }]}>{label}</Text>
    </View>
  );
}

function Row({
  icon: Icon,
  label,
  value,
  badge,
  onPress,
  divided,
  danger,
  wrap,
  chevron = true,
}: {
  icon: IconComponent;
  label: string;
  value?: string;
  badge?: React.ReactNode;
  onPress: () => void;
  divided?: boolean;
  danger?: boolean;
  wrap?: boolean;
  chevron?: boolean;
}) {
  const { colors } = useTheme();
  const s = useStyles();
  return (
    <Pressable onPress={onPress} style={[s.row, divided && s.divided]}>
      <View style={s.rowIcon}>
        <Icon width={17} height={17} />
      </View>
      <Text style={[s.rowLabel, danger && { color: colors.dangerText }, wrap && { flexShrink: 1 }]} numberOfLines={wrap ? 2 : 1}>
        {label}
      </Text>
      <View style={{ flex: 1 }} />
      {value ? <Text style={s.rowValue}>{value}</Text> : null}
      {badge}
      {chevron ? <SetChevron width={17} height={17} /> : null}
    </Pressable>
  );
}

const useStyles = makeStyles((colors) => ({
  profile: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16 },
  avatar: { width: 60, height: 60, borderRadius: 30, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontFamily: fonts.black, fontSize: 22, color: colors.onGold },
  name: { fontFamily: fonts.extrabold, fontSize: 19, color: colors.gold },
  email: { fontFamily: fonts.regular, fontSize: 13, color: colors.textWarm, paddingTop: 2 },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, paddingTop: 6 },
  section: { fontFamily: fonts.semibold, fontSize: 12, letterSpacing: 0.8, textTransform: 'uppercase', color: colors.textMuted, paddingTop: 12, paddingBottom: 6 },
  row: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 14 },
  divided: { borderTopWidth: 1, borderTopColor: colors.divider },
  rowIcon: { width: 34, height: 34, borderRadius: 10, backgroundColor: colors.chip, alignItems: 'center', justifyContent: 'center' },
  themes: { marginBottom: 14 },
  rowLabel: { fontFamily: fonts.semibold, fontSize: 16, color: colors.text },
  rowValue: { fontFamily: fonts.regular, fontSize: 14, color: colors.textCaption },
  status: { height: 24, paddingHorizontal: 10, borderRadius: 12, backgroundColor: 'rgba(52,168,83,0.14)', justifyContent: 'center' },
  statusText: { fontFamily: fonts.bold, fontSize: 11, letterSpacing: 0.3, color: colors.success },
  version: { fontFamily: fonts.regular, fontSize: 12, color: colors.textFaint, textAlign: 'center', paddingTop: 10 },
}));

