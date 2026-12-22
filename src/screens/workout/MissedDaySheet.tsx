import { useState } from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { MissedDay, PlannedItem } from '../../api/workoutTypes';
import { fonts, makeStyles, useTheme } from '../../theme';
import { SlideUp } from '../../components/SlideUp';
import { OutlineButton, PrimaryButton } from '../../components/ui';
import { haptic } from '../../ux/feedback';

/** backend src/library/muscles.ts MUSCLE_LABELS */
const MUSCLES: Record<string, string> = {
  upper_chest: 'Upper chest',
  mid_chest: 'Chest',
  front_delts: 'Shoulders',
  side_delts: 'Side delts',
  rear_delts: 'Rear delts',
  lats: 'Lats',
  upper_back: 'Upper back',
  quads: 'Quads',
  posterior_chain: 'Hamstrings & glutes',
  hamstrings: 'Hamstrings',
  glutes: 'Glutes',
  adductors: 'Adductors',
  biceps: 'Biceps',
  triceps: 'Triceps',
  forearms: 'Forearms & grip',
  core: 'Core',
};

const weekday = (date: string) => new Date(`${date}T12:00:00Z`).toLocaleDateString('en-US', { weekday: 'long', timeZone: 'UTC' });

/**
 * Shown once when today's workout opens after a missed (or unfinished) lift
 * day: some of that day's exercises, to add to today if the athlete wants.
 */
export function MissedDaySheet({
  missed,
  onAdd,
  onCancel,
  onResume,
  onViewAll,
}: {
  missed: MissedDay;
  onAdd: (items: PlannedItem[]) => void;
  onCancel: () => void;
  /** Started but not finished: carry on with it instead. */
  onResume?: () => void;
  onViewAll: () => void;
}) {
  const { colors } = useTheme();
  const s = useStyles();
  const insets = useSafeAreaInsets();
  const [picked, setPicked] = useState<Set<string>>(() => new Set());
  const day = weekday(missed.date);
  const toggle = (key: string) => {
    haptic.select();
    setPicked((current) => {
      const next = new Set(current);
      if (!next.delete(key)) next.add(key);
      return next;
    });
  };
  const chosen = missed.items.filter((i) => picked.has(i.key));

  return (
    <Modal transparent animationType="fade" onRequestClose={onCancel} statusBarTranslucent>
      <View style={s.root}>
        <Pressable style={s.backdrop} onPress={onCancel} accessibilityLabel="Dismiss" />
        <SlideUp onDismiss={onCancel} style={[s.sheet, { paddingBottom: Math.max(insets.bottom, 20) }]}>
          <View style={s.grabber} />
          <Text style={s.eyebrow}>{missed.started ? 'Unfinished workout' : 'Missed day'}</Text>
          <Text style={s.title}>{missed.started ? `You didn’t finish ${day}’s lift.` : `You missed ${day}’s lift.`}</Text>
          <Text style={s.lead}>Want to make up some work? Pick any of these to add to today’s workout. It’s optional.</Text>

          <ScrollView style={{ maxHeight: 320, marginTop: 14 }} bounces={false}>
            {missed.items.map((item, i) => {
              const on = picked.has(item.key);
              return (
                <Pressable
                  key={item.key}
                  onPress={() => toggle(item.key)}
                  style={({ pressed }) => [s.row, i > 0 && s.divided, pressed && { opacity: 0.7 }]}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: on }}
                >
                  <View style={[s.box, on && s.boxOn]}>{on ? <Text style={s.tick}>✓</Text> : null}</View>
                  <View style={{ flex: 1 }}>
                    <Text style={[s.name, on && { color: colors.gold }]}>{item.name}</Text>
                    <Text style={s.meta}>
                      {item.prescription.text}
                      {item.muscle ? ` · ${MUSCLES[item.muscle] ?? item.muscle}` : item.femaleAddition ? ' · ACL / hip stability' : ''}
                    </Text>
                  </View>
                </Pressable>
              );
            })}
          </ScrollView>

          <View style={{ paddingTop: 16, gap: 10 }}>
            <PrimaryButton label={chosen.length ? `Add ${chosen.length} to today` : 'Add to today'} disabled={!chosen.length} onPress={() => onAdd(chosen)} />
            {onResume ? <OutlineButton label={`Resume ${day}’s workout`} onPress={onResume} /> : null}
            <View style={s.links}>
              <Pressable onPress={onViewAll} hitSlop={8}>
                <Text style={s.link}>View full workout</Text>
              </Pressable>
              <Pressable onPress={onCancel} hitSlop={8}>
                <Text style={[s.link, { color: colors.textMuted }]}>Cancel</Text>
              </Pressable>
            </View>
          </View>
        </SlideUp>
      </View>
    </Modal>
  );
}

const useStyles = makeStyles((colors) => ({
  root: { flex: 1, justifyContent: 'flex-end' },
  backdrop: { position: 'absolute', inset: 0, backgroundColor: 'rgba(0,0,0,0.62)' },
  sheet: {
    backgroundColor: colors.sheet,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingTop: 10,
    paddingHorizontal: 24,
  },
  grabber: { alignSelf: 'center', width: 40, height: 5, borderRadius: 3, backgroundColor: colors.borderStrong, marginBottom: 14 },
  eyebrow: { fontFamily: fonts.bold, fontSize: 12, letterSpacing: 1, color: colors.gold, textTransform: 'uppercase' },
  title: { fontFamily: fonts.extrabold, fontSize: 22, color: colors.text, paddingTop: 6 },
  lead: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, color: colors.textMuted, paddingTop: 6 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 12 },
  divided: { borderTopWidth: 1, borderTopColor: colors.divider },
  box: { width: 24, height: 24, borderRadius: 6, borderWidth: 2, borderColor: colors.borderStrong, alignItems: 'center', justifyContent: 'center' },
  boxOn: { backgroundColor: colors.goldFill, borderColor: colors.goldFill },
  tick: { fontFamily: fonts.extrabold, fontSize: 14, color: '#0a0a0f' },
  name: { fontFamily: fonts.bold, fontSize: 16, color: colors.text },
  meta: { fontFamily: fonts.regular, fontSize: 13, color: colors.textHint, paddingTop: 2 },
  links: { flexDirection: 'row', justifyContent: 'space-between', paddingTop: 6, paddingHorizontal: 4 },
  link: { fontFamily: fonts.bold, fontSize: 14, color: colors.gold },
}));
