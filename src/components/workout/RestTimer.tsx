import { useEffect, useRef, useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { fonts, radii, makeStyles } from '../../theme';
import { Timer } from '../../assets/icons';
import { haptic } from '../../ux/feedback';

/** Counts down the rest after a logged set: ±15 s to adjust, tap Skip to end it early. */
export function RestTimer({
  endsAt,
  total,
  onDone,
  onAdjust,
}: {
  endsAt: number;
  /** The full rest in seconds, for the progress bar. */
  total: number;
  onDone: () => void;
  onAdjust: (seconds: number) => void;
}) {
  const s = useStyles();
  const [now, setNow] = useState(() => Date.now());
  const left = Math.max(0, Math.ceil((endsAt - now) / 1000));
  const finished = useRef(false);

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (left > 0 || finished.current) return;
    finished.current = true;
    // Rest is over: a buzz so the athlete can look up from their phone.
    haptic.success();
    onDone();
  }, [left, onDone]);

  const progress = total > 0 ? Math.min(1, left / total) : 0;

  return (
    <View style={s.wrap} accessibilityLiveRegion="polite">
      <View style={[s.bar, { width: `${progress * 100}%` }]} />
      <Timer width={18} height={18} />
      <Text style={s.label}>Rest</Text>
      <Pressable onPress={() => onAdjust(-15)} hitSlop={8} style={({ pressed }) => [s.adjust, pressed && { opacity: 0.6 }]} accessibilityLabel="15 seconds less rest">
        <Text style={s.adjustText}>−15</Text>
      </Pressable>
      <Text style={s.time}>
        {Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}
      </Text>
      <Pressable onPress={() => onAdjust(15)} hitSlop={8} style={({ pressed }) => [s.adjust, pressed && { opacity: 0.6 }]} accessibilityLabel="15 seconds more rest">
        <Text style={s.adjustText}>+15</Text>
      </Pressable>
      <Pressable onPress={onDone} hitSlop={10} accessibilityRole="button" style={({ pressed }) => pressed && { opacity: 0.6 }}>
        <Text style={s.skip}>Skip</Text>
      </Pressable>
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  wrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    height: 48,
    borderRadius: radii.md,
    backgroundColor: colors.goldTint,
    borderWidth: 1,
    borderColor: colors.goldBorder,
    marginBottom: 10,
    overflow: 'hidden',
  },
  bar: { position: 'absolute', left: 0, top: 0, bottom: 0, backgroundColor: 'rgba(212,160,23,0.14)' },
  label: { flex: 1, fontFamily: fonts.bold, fontSize: 14, color: colors.text },
  adjust: { height: 28, paddingHorizontal: 8, borderRadius: 8, borderWidth: 1, borderColor: colors.goldBorder, justifyContent: 'center' },
  adjustText: { fontFamily: fonts.bold, fontSize: 12, color: colors.textSoft, fontVariant: ['tabular-nums'] },
  time: { minWidth: 44, textAlign: 'center', fontFamily: fonts.extrabold, fontSize: 18, color: colors.gold, fontVariant: ['tabular-nums'] },
  skip: { fontFamily: fonts.bold, fontSize: 14, color: colors.textMuted },
}));
