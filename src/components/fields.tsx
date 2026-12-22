import { ReactNode, useState } from 'react';
import { Platform, Pressable, StyleProp, Text, TextInput, TextInputProps, View, ViewStyle } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';

import { fonts, radii, makeStyles, useTheme } from '../theme';
import type { IconComponent } from '../assets/icons';
import { ChevronDown } from '../assets/icons';

export function FieldLabel({ children }: { children: string }) {
  const s = useStyles();
  return <Text style={s.label}>{children}</Text>;
}

function Shell({ icon: Icon, children, trailing, height, grow = false }: { icon: IconComponent; children: ReactNode; trailing?: ReactNode; height: number; grow?: boolean }) {
  const s = useStyles();
  return (
    // A multi-line field grows with its text (from the usual height), icon at the top.
    <View style={[s.field, grow ? { minHeight: height, alignItems: 'flex-start', paddingVertical: 13 } : { height }]}>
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
  const { colors } = useTheme();
  const s = useStyles();
  return (
    <View style={[{ paddingTop: 12 }, style]}>
      <FieldLabel>{label}</FieldLabel>
      <Shell icon={icon} height={height} grow={!!input.multiline}>
        <TextInput
          {...input}
          placeholderTextColor={colors.textDim}
          selectionColor={colors.gold}
          style={[s.input, input.multiline && s.multiline]}
          textAlignVertical={input.multiline ? 'top' : undefined}
        />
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
  const { colors, scheme } = useTheme();
  const s = useStyles();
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
          themeVariant={scheme}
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
  const { colors } = useTheme();
  const s = useStyles();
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

const useStyles = makeStyles((colors) => ({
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
  /** Up to about 7 lines, then it scrolls. */
  multiline: { lineHeight: 22, maxHeight: 154 },
  value: { fontFamily: fonts.regular, fontSize: 16, color: colors.text },
  menu: { marginTop: 6, borderRadius: radii.input, backgroundColor: colors.input, borderWidth: 1, borderColor: colors.border, overflow: 'hidden' },
  option: { paddingHorizontal: 16, paddingVertical: 12 },
  optionText: { fontFamily: fonts.regular, fontSize: 15, color: colors.text },
}));
