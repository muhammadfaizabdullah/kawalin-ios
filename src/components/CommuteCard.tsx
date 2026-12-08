import { Feather } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { findStation } from '../data/stations';
import { SOUND_MODE_LABELS } from '../services/alarmService';
import { colors, space, tabular, type } from '../theme/tokens';
import type { SavedCommute } from '../types/transit';
import { formatRadius } from '../utils/haversine';

interface Props {
  commute: SavedCommute;
  onPress: (c: SavedCommute) => void;
  onLongPress: (c: SavedCommute) => void;
  onDelete?: (c: SavedCommute) => void;
}

export function CommuteCard({ commute, onPress, onLongPress, onDelete }: Props) {
  const origin = findStation(commute.originId);
  const dest = findStation(commute.destinationId);
  if (!origin || !dest) return null;

  return (
    <Pressable
      onPress={() => onPress(commute)}
      onLongPress={() => onLongPress(commute)}
      delayLongPress={450}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
      accessibilityRole="button"
      accessibilityLabel={`${commute.label}: ${origin.name} ke ${dest.name}. Ketuk untuk langsung mengaktifkan alarm.`}
    >
      <View style={styles.top}>
        <View style={styles.labelRow}>
          <Feather name="bookmark" size={11} color={colors.brand} />
          <Text style={styles.label} numberOfLines={1}>{commute.label}</Text>
        </View>
        <View style={styles.topRight}>
          {onDelete && (
            <Pressable
              onPress={(e) => {
                e.stopPropagation();
                onDelete(commute);
              }}
              hitSlop={8}
              style={styles.delBtn}
              accessibilityLabel={`Hapus ${commute.label}`}
            >
              <Feather name="x" size={14} color={colors.inkSecondary} />
            </Pressable>
          )}
        </View>
      </View>
      <Text style={styles.route} numberOfLines={2}>
        {origin.name} <Text style={styles.arrow}>→</Text> {dest.name}
      </Text>
      <View style={styles.bottom}>
        <Text style={styles.meta}>
          {commute.triggerMode === 'station'
            ? `${commute.stationOffset ?? 1} stasiun sblmnya`
            : formatRadius(commute.radius)}{' '}
          · {SOUND_MODE_LABELS[commute.soundMode].title}
        </Text>
        <View style={styles.go}>
          <Feather name="play" size={12} color={colors.onInk} />
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    width: 210,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    padding: space.md,
    gap: space.sm,
  },
  pressed: { borderColor: colors.brand },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  labelRow: { flexDirection: 'row', alignItems: 'center', gap: 4, flex: 1, marginRight: 6 },
  label: { ...type.label, flexShrink: 1 },
  topRight: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  delBtn: { padding: 2 },
  modes: { flexDirection: 'row', gap: 3 },
  modeDot: { width: 10, height: 10, borderRadius: 5 },
  route: { ...type.heading, minHeight: 44 },
  arrow: { color: colors.inkSecondary },
  bottom: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  meta: { ...type.caption, ...tabular },
  go: { width: 28, height: 28, borderRadius: 14, backgroundColor: colors.brand, alignItems: 'center', justifyContent: 'center' },
});
