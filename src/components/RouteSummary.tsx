import { Feather } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';
import { getStation } from '../data/stations';
import { colors, modeColors, space, type } from '../theme/tokens';
import type { PlannedRoute } from '../types/transit';
import { ModeBadge } from './ModeBadge';

/** Ringkasan rute ala papan informasi: tiap leg satu baris, transit di antaranya. */
export function RouteSummary({ route }: { route: PlannedRoute }) {
  return (
    <View style={styles.wrap}>
      {route.legs.map((leg, i) => {
        const from = getStation(leg.stationIds[0]);
        const to = getStation(leg.stationIds[leg.stationIds.length - 1]);
        const stops = leg.stationIds.length - 1;
        const transfer = route.transfers[i];
        return (
          <View key={`${leg.lineId}-${i}`}>
            <View style={styles.leg}>
              <View style={[styles.rail, { backgroundColor: modeColors[leg.mode] }]} />
              <View style={styles.legBody}>
                <View style={styles.legTop}>
                  <ModeBadge mode={leg.mode} />
                  <Text style={styles.lineName}>{leg.lineName}</Text>
                </View>
                <Text style={styles.legRoute} numberOfLines={1}>
                  {from.name} → {to.name}
                </Text>
                <Text style={styles.stops}>{stops} pemberhentian</Text>
              </View>
            </View>
            {transfer && (
              <View style={styles.transfer}>
                <Feather name="repeat" size={14} color={colors.ink} />
                <Text style={styles.transferText}>
                  Transit di {getStation(transfer.fromStationId).name}
                  {transfer.walking ? ` · jalan kaki ke ${getStation(transfer.toStationId).name}` : ' · ganti kereta'}
                </Text>
              </View>
            )}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { borderWidth: 1, borderColor: colors.border, borderRadius: 6, backgroundColor: colors.surface, padding: space.md, gap: space.sm },
  leg: { flexDirection: 'row', gap: space.md },
  rail: { width: 3, borderRadius: 2 },
  legBody: { flex: 1, gap: 3 },
  legTop: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  lineName: { ...type.caption, fontWeight: '700', color: colors.ink },
  legRoute: type.body,
  stops: { ...type.caption, fontVariant: ['tabular-nums'] },
  transfer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    marginTop: space.sm,
    paddingVertical: 6,
    paddingHorizontal: space.sm,
    borderRadius: 4,
    backgroundColor: colors.paper,
  },
  transferText: { ...type.caption, color: colors.ink, fontWeight: '600', flex: 1 },
});
