import { ReactNode, useState } from 'react';
import { Platform, Pressable, StyleProp, StyleSheet, Text, TextInput, TextInputProps, View, ViewStyle } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';

import { colors, fonts, radii } from '../theme';
import type { IconComponent } from '../assets/icons';
import { ChevronDown } from '../assets/icons';

export function FieldLabel({ children }: { children: string }) {
  return <Text style={s.label}>{children}</Text>;
}

function Shell({ icon: Icon, children, trailing, height }: { icon: IconComponent; children: ReactNode; trailing?: ReactNode; height: number }) {
  return (
    <View style={[s.field, { height }]}>
      <Icon width={18} height={18} />
      <View style={{ flex: 1 }}>{children}</View>
      {trailing}
    </View>
  );
}

/** Compact labelled text input (46px in sheets, 52px on full screens). */
export function InputField({
  label,
  icon,
  height = 46,
  style,
  ...input
}: TextInputProps & { label: string; icon: IconComponent; height?: number; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[{ paddingTop: 12 }, style]}>
      <FieldLabel>{label}</FieldLabel>
      <Shell icon={icon} height={height}>
        <TextInput {...input} placeholderTextColor={colors.textDim} selectionColor={colors.gold} style={s.input} />
      </Shell>
    </View>
  );
}

/** Field that opens the native date or time picker. */
export function PickerField({
  label,
  icon,
  mode,
  value,
  onChange,
  format,
  height = 46,
  style,
}: {
  label: string;
  icon: IconComponent;
  mode: 'date' | 'time';
  value: Date;
  onChange: (d: Date) => void;
  format: (d: Date) => string;
  height?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const [open, setOpen] = useState(false);
  return (
    <View style={[{ paddingTop: 12 }, style]}>
      <FieldLabel>{label}</FieldLabel>
      <Pressable onPress={() => setOpen((o) => !o)}>
        <Shell icon={icon} height={height}>
          <Text style={s.value}>{format(value)}</Text>
        </Shell>
      </Pressable>
      {open ? (
        <DateTimePicker
          value={value}
          mode={mode}
          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
          themeVariant="dark"
          textColor={colors.text}
          onChange={(event, d) => {
            if (Platform.OS !== 'ios') setOpen(false);
            if (event.type === 'set' && d) onChange(d);
          }}
        />
      ) : null}
    </View>
  );
}

/** Dropdown field with an inline option list. */
export function SelectField<T extends string>({
  label,
  icon,
  value,
  options,
  onChange,
}: {
  label: string;
  icon: IconComponent;
  value: T;
  options: readonly T[];
  onChange: (v: T) => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <View style={{ paddingTop: 12 }}>
      <FieldLabel>{label}</FieldLabel>
      <Pressable onPress={() => setOpen((o) => !o)}>
        <Shell icon={icon} height={46} trailing={<ChevronDown width={18} height={18} />}>
          <Text style={s.value}>{value}</Text>
        </Shell>
      </Pressable>
      {open ? (
        <View style={s.menu}>
          {options.map((o) => (
            <Pressable
              key={o}
              style={s.option}
              onPress={() => {
                onChange(o);
                setOpen(false);
              }}
            >
              <Text style={[s.optionText, o === value && { color: colors.gold, fontFamily: fonts.bold }]}>{o}</Text>
            </Pressable>
          ))}
        </View>
      ) : null}
    </View>
  );
}

const s = StyleSheet.create({
  label: { fontFamily: fonts.semibold, fontSize: 12, letterSpacing: 0.8, textTransform: 'uppercase', color: colors.textMuted, paddingBottom: 6 },
  field: {
    borderRadius: radii.input,
    backgroundColor: colors.input,
    borderWidth: 1,
    borderColor: colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
  },
  input: { fontFamily: fonts.regular, fontSize: 16, color: colors.text, padding: 0 },
  value: { fontFamily: fonts.regular, fontSize: 16, color: colors.text },
  menu: { marginTop: 6, borderRadius: radii.input, backgroundColor: colors.input, borderWidth: 1, borderColor: colors.border, overflow: 'hidden' },
  option: { paddingHorizontal: 16, paddingVertical: 12 },
  optionText: { fontFamily: fonts.regular, fontSize: 15, color: colors.text },
});
