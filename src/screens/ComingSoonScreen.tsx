import { Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';

import { useTheme } from '../theme';
import { NavHeader, Screen, Spacer, useUiStyles } from '../components/ui';

const TITLES: Record<string, string> = {
  Settings: 'Settings',
  EditProfile: 'Edit Profile',
};

/** Placeholder for sections still being built from the Figma file. */
export default function ComingSoonScreen() {
  const { colors } = useTheme();
  const ui = useUiStyles();
  const navigation = useNavigation();
  const route = useRoute();
  const title = TITLES[route.name] ?? route.name;
  const body = (
    <>
      <Spacer h={26} />
      <Text style={ui.h1}>{title}</Text>
      <Text style={[ui.lead, { paddingTop: 10 }]}>This screen is next in the build.</Text>
    </>
  );
  if (!navigation.canGoBack()) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top']}>
        <View style={{ paddingHorizontal: 24 }}>{body}</View>
      </SafeAreaView>
    );
  }
  return <Screen header={<NavHeader title={title} onBack={navigation.goBack} />}>{body}</Screen>;
}
