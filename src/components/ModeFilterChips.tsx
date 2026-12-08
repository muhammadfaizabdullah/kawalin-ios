import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { colors, modeColors, space } from '../theme/tokens';
import type { TransitMode } from '../types/transit';

export type ModeFilter = TransitMode | 'ALL';

const OPTIONS: { value: ModeFilter; label: string }[] = [
  { value: 'ALL', label: 'Semua' },
  { value: 'KRL', label: 'KRL' },
  { value: 'MRT', label: 'MRT' },
  { value: 'LRT', label: 'LRT' },
  { value: 'TJ', label: 'TJ' },
];

interface Props {
  value: ModeFilter;
  onChange: (v: ModeFilter) => void;
}

export function ModeFilterChips({ value, onChange }: Props) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row} keyboardShouldPersistTaps="handled">
      {OPTIONS.map((o) => {
        const active = o.value === value;
        return (
          <Pressable
            key={o.value}
            onPress={() => onChange(o.value)}
            style={[styles.chip, active && styles.chipActive]}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
          >
            {o.value !== 'ALL' && <View style={[styles.dot, { backgroundColor: modeColors[o.value] }]} />}
            <Text style={[styles.text, active && styles.textActive]}>{o.label}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { gap: space.sm, paddingHorizontal: space.lg },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 36,
    paddingHorizontal: 14,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  chipActive: { backgroundColor: colors.brand, borderColor: colors.brand },
  dot: { width: 8, height: 8, borderRadius: 4 },
  text: { fontSize: 14, fontWeight: '700', color: colors.ink },
  textActive: { color: colors.onInk },
});
