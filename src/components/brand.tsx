import { StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

import { fonts, makeStyles, useTheme } from '../theme';
import { LogoMark } from '../assets/icons';

/** The app's logo tile (login and Home), drawn at 104 px and scaled to `size`. */
export function AppMark({ size = 104 }: { size?: number }) {
  const { colors } = useTheme();
  const s = useStyles();
  const k = size / 104;
  const small = { position: 'absolute' as const, left: 0, width: 102 * k, textAlign: 'center' as const, color: colors.goldFill };
  return (
    <View style={[s.shadow, { borderRadius: 21 * k }]}>
      <LinearGradient
        colors={['#0f0f18', '#0a0a0f']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[s.mark, { width: size, height: size, borderRadius: 21 * k }]}
      >
        <LogoMark width={size} height={size} style={StyleSheet.absoluteFill} />
        <Text style={[small, { top: 11.3 * k, fontFamily: fonts.black, fontSize: 11.3 * k, letterSpacing: 1.7 * k, opacity: 0.8 }]}>ATHLETE</Text>
        <Text style={[small, { top: 34.69 * k, fontFamily: fonts.black, fontSize: 31.2 * k, lineHeight: 31.2 * k }]}>A</Text>
        <Text style={[small, { top: 84.89 * k, fontFamily: fonts.extrabold, fontSize: 10.4 * k, letterSpacing: 1.3 * k }]}>OPCENTER</Text>
      </LinearGradient>
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  // shadow: 0 12px 36px rgba(212,160,23,0.18)
  shadow: { shadowColor: colors.goldFill, shadowOffset: { width: 0, height: 12 }, shadowOpacity: 0.18, shadowRadius: 36, elevation: 10 },
  mark: { borderWidth: 1, borderColor: colors.goldBorder, overflow: 'hidden' },
}));
