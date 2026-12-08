import { Feather } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, type } from '../theme/tokens';

export interface SegmentOption<T extends string | number> {
  value: T;
  label: string;
  icon?: keyof typeof Feather.glyphMap;
}

interface Props<T extends string | number> {
  options: SegmentOption<T>[];
  value: T;
  onChange: (v: T) => void;
  accessibilityLabel?: string;
}

export function SegmentedControl<T extends string | number>({ options, value, onChange, accessibilityLabel }: Props<T>) {
  return (
    <View style={styles.track} accessibilityRole="radiogroup" accessibilityLabel={accessibilityLabel}>
      {options.map((o, i) => {
        const active = o.value === value;
        return (
          <Pressable
            key={String(o.value)}
            onPress={() => onChange(o.value)}
            style={[styles.segment, i > 0 && styles.divider, active && styles.active]}
            accessibilityRole="radio"
            accessibilityState={{ checked: active }}
          >
            {o.icon && <Feather name={o.icon} size={16} color={active ? colors.onInk : colors.ink} />}
            <Text style={[styles.label, active && styles.labelActive]}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    flexDirection: 'row',
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: 6,
    overflow: 'hidden',
    backgroundColor: colors.surface,
  },
  segment: { flex: 1, height: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  divider: { borderLeftWidth: 1, borderLeftColor: colors.borderStrong },
  active: { backgroundColor: colors.brand },
  label: { ...type.body, fontWeight: '700', fontVariant: ['tabular-nums'] },
  labelActive: { color: colors.onInk },
});
