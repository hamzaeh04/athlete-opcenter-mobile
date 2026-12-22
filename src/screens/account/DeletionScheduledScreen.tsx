import { useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import type { RootStackParamList } from '../../navigation/types';
import { fonts, makeStyles, useTheme } from '../../theme';
import { OutlineButton } from '../../components/ui';
import { Footer, GlowCard, GoldButton } from '../../components/app';
import { longDate, useAccount } from '../../state/account';
import { errorMessage, useSession } from '../../state/session';
import { ClockRedLg, RefreshGold } from '../../assets/icons';

type Props = NativeStackScreenProps<RootStackParamList, 'DeletionScheduled'>;

export default function DeletionScheduledScreen({ navigation }: Props) {
  const { colors } = useTheme();
  const s = useStyles();
  const { state, restore } = useAccount();
  const { signOut } = useSession();
  const [busy, setBusy] = useState(false);
  const when = state.deletionOn ? longDate(state.deletionOn) : '';

  const restoreNow = async () => {
    setBusy(true);
    try {
      await restore();
      navigation.reset({ index: 0, routes: [{ name: 'Main' }] });
    } catch (error) {
      Alert.alert('Couldn’t restore', errorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={s.screen} edges={['top', 'left', 'right']}>
      <View style={s.body}>
        <View style={s.icon}>
          <ClockRedLg width={44} height={44} />
        </View>
        <Text style={s.title}>Account scheduled for deletion</Text>
        <Text style={s.lead}>
          Your data will be permanently deleted on <Text style={{ fontFamily: fonts.bold, color: colors.text }}>{when}</Text>. Log in before then if you
          change your mind.
        </Text>

        <GlowCard style={s.restore}>
          <View style={s.restoreHead}>
            <RefreshGold width={18} height={18} />
            <Text style={s.restoreTitle}>Restore your account?</Text>
          </View>
          <Text style={s.restoreBody}>Restoring keeps everything: your program, workout history, calendar and nutrition logs.</Text>
          <GoldButton label={busy ? 'Restoring…' : 'Restore'} style={{ marginTop: 12 }} onPress={busy ? undefined : restoreNow} />
        </GlowCard>
      </View>
      <Footer>
        <OutlineButton
          label="Log out"
          onPress={async () => {
            await signOut();
            navigation.reset({ index: 0, routes: [{ name: 'Login' }] });
          }}
        />
      </Footer>
    </SafeAreaView>
  );
}

const useStyles = makeStyles((colors) => ({
  screen: { flex: 1, backgroundColor: colors.bg },
  body: { flex: 1, alignItems: 'center', paddingTop: 96, paddingHorizontal: 24 },
  icon: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: 'rgba(229,72,77,0.1)',
    borderWidth: 1,
    borderColor: colors.dangerBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { fontFamily: fonts.extrabold, fontSize: 26, letterSpacing: -0.4, color: colors.text, textAlign: 'center', paddingTop: 22 },
  lead: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 22, color: colors.textMuted, textAlign: 'center', paddingTop: 10 },
  restore: { alignSelf: 'stretch', marginTop: 34, padding: 16 },
  restoreHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  restoreTitle: { fontFamily: fonts.extrabold, fontSize: 17, color: colors.gold },
  restoreBody: { fontFamily: fonts.regular, fontSize: 13, color: colors.textWarm, paddingLeft: 28, paddingTop: 6 },
}));
