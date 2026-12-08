import { StyleSheet, Text, View } from 'react-native';
import { modeColors, modeLabels } from '../theme/tokens';
import type { TransitMode } from '../types/transit';

interface Props {
  mode: TransitMode;
  size?: 'sm' | 'md';
  /** Versi terbalik untuk dipakai di atas latar gelap/berwarna. */
  inverted?: boolean;
}

export function ModeBadge({ mode, size = 'sm', inverted = false }: Props) {
  const color = modeColors[mode];
  return (
    <View
      style={[
        styles.badge,
        size === 'md' && styles.md,
        inverted ? { backgroundColor: '#FFFFFF' } : { backgroundColor: color },
      ]}
      accessibilityLabel={`Mode ${modeLabels[mode]}`}
    >
      <Text style={[styles.text, size === 'md' && styles.textMd, { color: inverted ? color : '#FFFFFF' }]}>
        {modeLabels[mode]}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 3, alignSelf: 'flex-start', minWidth: 34, alignItems: 'center' },
  md: { paddingHorizontal: 8, paddingVertical: 4 },
  text: { fontSize: 11, fontWeight: '800', letterSpacing: 0.6 },
  textMd: { fontSize: 13 },
});
