import { useState } from 'react';
import { KeyboardAvoidingView, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import type { RootStackParamList } from '../../navigation/types';
import { fonts, makeStyles } from '../../theme';
import { SlideUp } from '../../components/SlideUp';
import { FormError, OutlineButton, PrimaryButton } from '../../components/ui';
import { IconSquare } from '../../components/app';
import { Chip, Segmented } from '../../components/onboarding';
import { FieldLabel, InputField } from '../../components/fields';
import { METRIC_UNITS, type MetricUnit } from '../../api/m3Types';
import { useProgress } from '../../state/progress';
import { newItemId } from '../../sync/syncedList';
import { CloseSm, Gauge } from '../../assets/icons';

type Props = NativeStackScreenProps<RootStackParamList, 'CustomMetric'>;

/** Adds one of the athlete's own sport metrics, or renames it (`id`). */
export default function CustomMetricSheet({ navigation, route }: Props) {
  const s = useStyles();
  const insets = useSafeAreaInsets();
  const { defs, saveMetric } = useProgress();
  const existing = defs.find((m) => m.custom && m.id === route.params?.id);
  const [name, setName] = useState(existing?.name ?? '');
  const [unit, setUnit] = useState<MetricUnit>(existing?.unit ?? 'mph');
  const [lower, setLower] = useState(existing?.lowerIsBetter ?? false);
  const [error, setError] = useState<string | null>(null);

  // Times are usually better when lower; the athlete can still change it.
  const pickUnit = (next: MetricUnit) => {
    setUnit(next);
    setLower(next === 's');
  };

  const save = () => {
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Give the metric a name.');
      return;
    }
    if (defs.some((m) => m.id !== existing?.id && m.name.toLowerCase() === trimmed.toLowerCase())) {
      setError(`You already have a metric called “${trimmed}”.`);
      return;
    }
    saveMetric({ id: (existing?.id ?? newItemId('cm')) as `cm-${string}`, name: trimmed, unit, lowerIsBetter: lower });
    navigation.goBack();
  };

  return (
    <KeyboardAvoidingView behavior="padding" style={s.root}>
      <Pressable style={s.backdrop} onPress={navigation.goBack} accessibilityLabel="Dismiss" />
      <SlideUp onDismiss={navigation.goBack} style={[s.sheet, { marginTop: insets.top + 40 }]}>
        <View style={s.grabber} />
        <ScrollView contentContainerStyle={{ paddingBottom: Math.max(insets.bottom, 20) }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <View style={s.head}>
            <Text style={s.title}>{existing ? 'Rename metric' : 'New metric'}</Text>
            <IconSquare icon={CloseSm} tone="surface" size={40} onPress={navigation.goBack} label="Close" />
          </View>

          <InputField label="Name" icon={Gauge} height={52} value={name} onChangeText={setName} placeholder="e.g. Grip strength" maxLength={40} autoFocus style={{ paddingTop: 14 }} />

          {existing ? (
            <Text style={s.note}>{`Measured in ${existing.unit}. The unit stays, so your logged values keep their meaning.`}</Text>
          ) : (
            <>
              <View style={{ paddingTop: 14 }}>
                <FieldLabel>Unit</FieldLabel>
              </View>
              <View style={s.chips}>
                {METRIC_UNITS.map((u) => (
                  <Chip key={u} size="sm" label={u} selected={u === unit} onPress={() => pickUnit(u)} />
                ))}
              </View>
              <View style={{ paddingTop: 14 }}>
                <FieldLabel>Better when</FieldLabel>
              </View>
              <Segmented
                options={[
                  { value: 'higher', label: 'Higher' },
                  { value: 'lower', label: 'Lower' },
                ]}
                value={lower ? 'lower' : 'higher'}
                onChange={(v) => setLower(v === 'lower')}
              />
            </>
          )}

          <FormError message={error} style={{ paddingTop: 10 }} />
          <View style={{ paddingTop: 18, gap: 10 }}>
            <PrimaryButton label={existing ? 'Save name' : 'Add metric'} onPress={save} />
            <OutlineButton label="Cancel" onPress={navigation.goBack} />
          </View>
        </ScrollView>
      </SlideUp>
    </KeyboardAvoidingView>
  );
}

const useStyles = makeStyles((colors) => ({
  root: { flex: 1, justifyContent: 'flex-end' },
  backdrop: { position: 'absolute', inset: 0, backgroundColor: 'rgba(0,0,0,0.62)' },
  sheet: {
    flexShrink: 1,
    backgroundColor: colors.sheet,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingTop: 10,
    paddingHorizontal: 24,
  },
  grabber: { alignSelf: 'center', width: 40, height: 5, borderRadius: 3, backgroundColor: colors.borderStrong },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 16 },
  title: { fontFamily: fonts.extrabold, fontSize: 26, color: colors.text },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingTop: 2 },
  note: { fontFamily: fonts.regular, fontSize: 13, color: colors.textCaption, paddingTop: 10 },
}));
