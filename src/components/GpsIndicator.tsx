import { StyleSheet, Pressable, Text, View } from 'react-native';
import { colors } from '../theme/tokens';
import type { GpsStatus } from '../types/transit';

const LABEL: Record<GpsStatus, string> = {
  off: 'GPS mati',
  searching: 'Mencari GPS',
  ok: 'GPS aktif',
  weak: 'Sinyal lemah',
};

interface Props {
  status: GpsStatus;
  onPress?: () => void;
}

export function GpsIndicator({ status, onPress }: Props) {
  const dotStyle =
    status === 'ok'
      ? { backgroundColor: colors.active, borderColor: colors.active }
      : status === 'weak' || status === 'searching'
        ? { backgroundColor: 'transparent', borderColor: colors.ink }
        : { backgroundColor: colors.inkMuted, borderColor: colors.inkMuted };

  return (
    <Pressable onPress={onPress} hitSlop={12} style={styles.wrap} accessibilityRole="button" accessibilityLabel={`Status lokasi: ${LABEL[status]}`}>
      <View style={[styles.dot, dotStyle]} />
      <Text style={[styles.text, status === 'off' && { color: colors.inkSecondary }]}>{LABEL[status]}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 28,
    paddingHorizontal: 10,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    backgroundColor: colors.surface,
  },
  dot: { width: 7, height: 7, borderRadius: 3.5, borderWidth: 1.5 },
  text: { fontSize: 11, fontWeight: '700', color: colors.ink },
});
