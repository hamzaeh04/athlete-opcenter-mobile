import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import type { RootStackParamList } from '../../navigation/types';
import { fonts, radii, makeStyles, useTheme } from '../../theme';
import { SlideUp } from '../../components/SlideUp';
import { FormError, OutlineButton, PrimaryButton } from '../../components/ui';
import { IconSquare } from '../../components/app';
import { Chip } from '../../components/onboarding';
import { FieldLabel, InputField, PickerField } from '../../components/fields';
import { MetricId, useProgress } from '../../state/progress';
import { dateKey, parseKey } from '../../state/calendar';
import { newItemId } from '../../sync/syncedList';
import { Calendar, CloseSm, Gauge, InfoMd } from '../../assets/icons';

type Props = NativeStackScreenProps<RootStackParamList, 'LogMetric'>;

export default function LogMetricSheet({ navigation, route }: Props) {
  const { colors } = useTheme();
  const s = useStyles();
  const insets = useSafeAreaInsets();
  const { log, entries, removeEntry, defs: METRICS, removeMetric } = useProgress();
  const [metric, setMetric] = useState<MetricId>(() => {
    const asked = route.params?.metric as MetricId | undefined;
    return METRICS.some((m) => m.id === asked) ? asked! : METRICS[0].id;
  });
  const [value, setValue] = useState('');
  const [date, setDate] = useState(new Date());
  const [method, setMethod] = useState('');
  const [error, setError] = useState<string | null>(null);
  // The first one, if the chosen metric was just deleted.
  const def = METRICS.find((m) => m.id === metric) ?? METRICS[0];
  const past = entries.filter((e) => e.metric === def.id).slice(-5).reverse();

  const save = () => {
    const n = Number(value);
    if (!(n > 0 && n <= 1000)) {
      setError(`Enter your ${def.name.toLowerCase()} in ${def.unit}.`);
      return;
    }
    if (date > new Date()) {
      setError('The date can’t be in the future.');
      return;
    }
    log({ id: newItemId('met'), metric: def.id, value: n, date: dateKey(date), method: method.trim() || undefined });
    navigation.goBack();
  };

  const confirmRemove = (id: string, label: string) =>
    Alert.alert('Delete this entry?', label, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => removeEntry(id) },
    ]);

  const confirmDeleteMetric = () => {
    const logged = entries.filter((e) => e.metric === def.id).length;
    const values = logged ? ` and its ${logged} logged value${logged === 1 ? '' : 's'}` : '';
    Alert.alert('Delete this metric?', `“${def.name}”${values} will be removed. This can’t be undone.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          removeMetric(def.id);
          navigation.goBack();
        },
      },
    ]);
  };

  const isToday = date.toDateString() === new Date().toDateString();

  return (
    <KeyboardAvoidingView behavior="padding" style={s.root}>
      <Pressable style={s.backdrop} onPress={navigation.goBack} accessibilityLabel="Dismiss" />
      <SlideUp onDismiss={navigation.goBack} style={[s.sheet, { marginTop: insets.top + 40 }]}>
        <View style={s.grabber} />
        <ScrollView contentContainerStyle={{ paddingBottom: Math.max(insets.bottom, 20) }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <View style={s.head}>
            <Text style={s.title}>Log metric</Text>
            <IconSquare icon={CloseSm} tone="surface" size={40} onPress={navigation.goBack} label="Close" />
          </View>

          <View style={{ paddingTop: 14 }}>
            <FieldLabel>Metric</FieldLabel>
          </View>
          <View style={s.chips}>
            {METRICS.map((m) => (
              <Chip key={m.id} label={m.name} selected={m.id === def.id} onPress={() => setMetric(m.id)} />
            ))}
            <Chip label="+ New" dashed onPress={() => navigation.replace('CustomMetric')} />
          </View>
          {def.custom ? (
            <View style={s.manage}>
              <Pressable onPress={() => navigation.navigate('CustomMetric', { id: def.id })} hitSlop={8}>
                <Text style={s.rename}>Rename</Text>
              </Pressable>
              <Pressable onPress={confirmDeleteMetric} hitSlop={8}>
                <Text style={s.entryDelete}>Delete metric</Text>
              </Pressable>
            </View>
          ) : null}

          <View style={{ paddingTop: 16 }}>
            <FieldLabel>Value</FieldLabel>
            <View style={s.ring}>
              <View style={s.valueField}>
                <Gauge width={18} height={18} />
                <TextInput
                  value={value}
                  onChangeText={(v) => setValue(v.replace(/[^\d.]/g, ''))}
                  placeholder="Enter value"
                  placeholderTextColor={colors.textDim}
                  keyboardType="decimal-pad"
                  selectionColor={colors.gold}
                  style={s.valueInput}
                  autoFocus
                />
                <Text style={s.unit}>{def.unit}</Text>
              </View>
            </View>
          </View>

          <PickerField
            label="Date"
            icon={Calendar}
            mode="date"
            height={52}
            value={date}
            onChange={setDate}
            format={(d) => `${isToday ? 'Today, ' : ''}${d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`}
            style={{ paddingTop: 14 }}
          />
          <InputField
            label="How was it measured? (optional)"
            icon={InfoMd}
            height={52}
            value={method}
            onChangeText={setMethod}
            placeholder="e.g. radar, sensor, coach timing"
            style={{ paddingTop: 14 }}
          />

          <FormError message={error} style={{ paddingTop: 10 }} />
          <View style={{ paddingTop: 18, gap: 10 }}>
            <PrimaryButton label="Save" onPress={save} />
            <OutlineButton label="Cancel" onPress={navigation.goBack} />
          </View>

          {past.length ? (
            <View style={{ paddingTop: 20 }}>
              <FieldLabel>{`Your ${def.name.toLowerCase()} entries`}</FieldLabel>
              {past.map((e) => {
                const label = `${e.value} ${def.unit} · ${parseKey(e.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`;
                return (
                  <View key={e.id} style={s.entry}>
                    <Text style={s.entryText}>
                      {label}
                      {e.method ? <Text style={s.entryMethod}>{` · ${e.method}`}</Text> : null}
                    </Text>
                    <Pressable onPress={() => confirmRemove(e.id, label)} hitSlop={8}>
                      <Text style={s.entryDelete}>Delete</Text>
                    </Pressable>
                  </View>
                );
              })}
            </View>
          ) : null}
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
  // focus ring: 0 0 0 4px rgba(212,160,23,0.12)
  ring: { margin: -4, borderWidth: 4, borderColor: 'rgba(212,160,23,0.12)', borderRadius: 18 },
  valueField: {
    height: 52,
    borderRadius: radii.input,
    backgroundColor: colors.input,
    borderWidth: 1,
    borderColor: colors.gold,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
  },
  valueInput: { flex: 1, height: '100%', fontFamily: fonts.regular, fontSize: 16, color: colors.text, padding: 0 },
  unit: { fontFamily: fonts.bold, fontSize: 15, color: colors.gold },
  manage: { flexDirection: 'row', gap: 20, paddingTop: 12 },
  rename: { fontFamily: fonts.bold, fontSize: 14, color: colors.gold },
  entry: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 10, borderTopWidth: 1, borderTopColor: colors.divider },
  entryText: { flex: 1, fontFamily: fonts.semibold, fontSize: 14, color: colors.text },
  entryMethod: { fontFamily: fonts.regular, color: colors.textCaption },
  entryDelete: { fontFamily: fonts.bold, fontSize: 14, color: colors.dangerText },
}));
