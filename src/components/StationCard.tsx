import { Feather } from '@expo/vector-icons';
import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, modeColors, space, tabular, type } from '../theme/tokens';
import type { Station } from '../types/transit';
import { formatDistance } from '../utils/haversine';
import { ModeBadge } from './ModeBadge';

interface Props {
  station: Station;
  distance?: number | null;
  onPress: (s: Station) => void;
  selected?: boolean;
}

function StationCardBase({ station, distance, onPress, selected }: Props) {
  return (
    <Pressable
      onPress={() => onPress(station)}
      style={({ pressed }) => [styles.card, selected && styles.selected, pressed && styles.pressed]}
      accessibilityRole="button"
      accessibilityLabel={`${station.mode} ${station.name}, ${station.line}`}
    >
      <View style={[styles.strip, { backgroundColor: modeColors[station.mode] }]} />
      <View style={styles.body}>
        <View style={styles.titleRow}>
          <Text style={styles.name} numberOfLines={1}>
            {station.name}
          </Text>
          {station.isTransitHub && (
            <View style={styles.hubTag}>
              <Feather name="repeat" size={10} color={colors.inkSecondary} />
              <Text style={styles.hubText}>Transit</Text>
            </View>
          )}
        </View>
        <View style={styles.metaRow}>
          <ModeBadge mode={station.mode} />
          <Text style={styles.line} numberOfLines={1}>
            {station.line}
          </Text>
        </View>
      </View>
      {distance != null && <Text style={styles.distance}>{formatDistance(distance)}</Text>}
    </Pressable>
  );
}

export const StationCard = memo(StationCardBase);

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 6,
    overflow: 'hidden',
    minHeight: 64,
  },
  selected: { borderColor: colors.brand, borderWidth: 1.5 },
  pressed: { backgroundColor: '#EFEFEC' },
  strip: { width: 4, alignSelf: 'stretch' },
  body: { flex: 1, paddingVertical: space.md, paddingHorizontal: space.md, gap: 6 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  name: { ...type.heading, flexShrink: 1 },
  hubTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 3,
    paddingHorizontal: 4,
    paddingVertical: 1,
  },
  hubText: { fontSize: 10, fontWeight: '700', color: colors.inkSecondary, letterSpacing: 0.3 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  line: { ...type.caption, flexShrink: 1 },
  distance: { ...type.caption, ...tabular, color: colors.ink, fontWeight: '700', marginRight: space.md },
});
