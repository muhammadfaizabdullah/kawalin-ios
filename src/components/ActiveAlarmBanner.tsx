import { Feather } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { findStation } from '../data/stations';
import { useCommuteStore } from '../store/useCommuteStore';
import { modeColors, space, tabular } from '../theme/tokens';
import { formatDistanceParts } from '../utils/haversine';
import { ModeBadge } from './ModeBadge';

export function ActiveAlarmBanner() {
  const activeTrip = useCommuteStore((s) => s.activeTrip);
  const activeTab = useCommuteStore((s) => s.activeTab);
  const setActiveTab = useCommuteStore((s) => s.setActiveTab);

  if (!activeTrip || activeTab === 'tracking') return null;

  const currentStage = activeTrip.stages[activeTrip.stageIndex];
  if (!currentStage) return null;

  const targetStation = findStation(currentStage.stationId);
  const modeColor = targetStation ? modeColors[targetStation.mode] : '#EF4444';
  const distance = activeTrip.lastDistance;
  const { value, unit } = formatDistanceParts(distance);

  return (
    <Pressable
      onPress={() => setActiveTab('tracking')}
      style={({ pressed }) => [styles.banner, pressed && { opacity: 0.92 }]}
      accessibilityRole="button"
      accessibilityLabel={`Alarm aktif menuju ${targetStation?.name ?? ''}, sisa jarak ${value} ${unit}. Ketuk untuk buka layar tracking.`}
    >
      <View style={styles.left}>
        <View style={[styles.pulseWrap, { backgroundColor: `${modeColor}33` }]}>
          <View style={[styles.pulseDot, { backgroundColor: modeColor }]} />
        </View>
        {targetStation && <ModeBadge mode={targetStation.mode} />}
        <View style={styles.info}>
          <Text style={[styles.label, { color: modeColor }]}>
            {currentStage.kind === 'transit' ? 'TRANSIT AKTIF' : 'ALARM AKTIF'}
          </Text>
          <Text style={styles.name} numberOfLines={1}>
            {targetStation?.name ?? 'Stasiun Tujuan'}
          </Text>
        </View>
      </View>

      <View style={styles.right}>
        {distance != null ? (
          <View style={styles.distCol}>
            <Text style={[styles.distVal, tabular]}>{value}</Text>
            <Text style={styles.distUnit}>{unit}</Text>
          </View>
        ) : (
          <Text style={styles.distWaiting}>Mencari GPS…</Text>
        )}
        <Feather name="chevron-right" size={16} color="#FFFFFF" />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#121212',
    paddingHorizontal: space.md,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: '#262626',
  },
  left: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    flex: 1,
  },
  pulseWrap: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: 'rgba(239, 68, 68, 0.25)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pulseDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#EF4444',
  },
  info: {
    flex: 1,
    gap: 1,
  },
  label: {
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 0.8,
    color: '#EF4444',
  },
  name: {
    fontSize: 13,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  right: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  distCol: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 2,
  },
  distVal: {
    fontSize: 16,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  distUnit: {
    fontSize: 11,
    fontWeight: '700',
    color: '#94A3B8',
  },
  distWaiting: {
    fontSize: 11,
    fontWeight: '600',
    color: '#94A3B8',
  },
});
