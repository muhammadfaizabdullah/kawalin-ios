import { Feather } from '@expo/vector-icons';
import { useMemo, useState, type ReactNode } from 'react';
import { FlatList, StyleSheet, Text, TextInput, View } from 'react-native';
import { stationsByMode, stopTerm } from '../data/stations';
import { useCommuteStore } from '../store/useCommuteStore';
import { colors, modeColors, space, type } from '../theme/tokens';
import type { Station, TransitMode } from '../types/transit';
import { haversineDistance } from '../utils/haversine';
import { ModeFilterChips, type ModeFilter } from './ModeFilterChips';
import { StationCard } from './StationCard';

interface Props {
  onSelect: (s: Station) => void;
  dockTop?: ReactNode;
  placeholder?: string;
  excludeId?: string;
  excludeIds?: string[];
  allowedMode?: TransitMode | null;
}

const normalize = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

export function StationBrowser({
  onSelect,
  dockTop,
  placeholder = 'Mau turun di mana?',
  excludeId,
  excludeIds,
  allowedMode,
}: Props) {
  const [mode, setMode] = useState<ModeFilter>('ALL');
  const [query, setQuery] = useState('');
  const lastFix = useCommuteStore((s) => s.lastFix);

  // Jika allowedMode dikunci dari titik awal/tujuan, gunakan mode tersebut
  const effectiveFilterMode: ModeFilter = allowedMode ?? mode;

  const data = useMemo(() => {
    const q = normalize(query.trim());
    const excludedSet = new Set<string>();
    if (excludeId) excludedSet.add(excludeId);
    if (excludeIds) excludeIds.forEach((id) => excludedSet.add(id));

    const list = stationsByMode(effectiveFilterMode)
      .filter((s) => !excludedSet.has(s.id))
      .filter((s) => !q || normalize(s.name).includes(q) || normalize(s.line).includes(q))
      .map((s) => ({ station: s, distance: lastFix ? haversineDistance(lastFix, s) : null }));
    if (lastFix) list.sort((a, b) => (a.distance ?? 0) - (b.distance ?? 0));
    return list;
  }, [effectiveFilterMode, query, lastFix, excludeId, excludeIds]);

  return (
    <View style={styles.root}>
      {allowedMode && (
        <View style={styles.lockNotice}>
          <View style={[styles.lockDot, { backgroundColor: modeColors[allowedMode] }]} />
          <Text style={styles.lockNoticeText}>
            Hanya menampilkan {stopTerm(allowedMode, false)} <Text style={styles.lockNoticeBold}>{allowedMode}</Text> agar sesuai dengan rute Anda
          </Text>
        </View>
      )}

      <FlatList
        data={data}
        keyExtractor={(i) => i.station.id}
        renderItem={({ item }) => <StationCard station={item.station} distance={item.distance} onPress={onSelect} />}
        contentContainerStyle={styles.list}
        ItemSeparatorComponent={Separator}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        ListHeaderComponent={
          <Text style={styles.listHeader}>
            {lastFix ? 'Terdekat dari posisi Anda' : 'Stasiun & halte'} {allowedMode ? `(${allowedMode})` : ''} · {data.length}
          </Text>
        }
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={type.heading}>Tidak ketemu</Text>
            <Text style={type.caption}>
              Tidak ada {stopTerm(allowedMode, false)} {allowedMode ? `(${allowedMode})` : ''} bernama “{query}”.
            </Text>
          </View>
        }
      />

      <View style={styles.dock}>
        {dockTop}

        {!allowedMode ? (
          <ModeFilterChips value={mode} onChange={setMode} />
        ) : (
          <View style={styles.lockedBar}>
            <View style={[styles.lockedTag, { backgroundColor: modeColors[allowedMode] }]}>
              <Text style={styles.lockedTagText}>{allowedMode}</Text>
            </View>
            <Text style={styles.lockedBarText}>Mode Terkunci: {allowedMode} ({stopTerm(allowedMode)})</Text>
          </View>
        )}

        <View style={styles.searchWrap}>
          <Feather name="search" size={20} color={colors.inkSecondary} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder={placeholder}
            placeholderTextColor={colors.inkSecondary}
            style={styles.input}
            returnKeyType="search"
            autoCorrect={false}
            accessibilityLabel={placeholder}
          />
          {query.length > 0 && (
            <Feather
              name="x"
              size={20}
              color={colors.ink}
              onPress={() => setQuery('')}
              accessibilityLabel="Hapus pencarian"
            />
          )}
        </View>
      </View>
    </View>
  );
}

const Separator = () => <View style={{ height: space.sm }} />;

const styles = StyleSheet.create({
  root: { flex: 1 },
  lockNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: space.lg,
    marginTop: space.sm,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 6,
    backgroundColor: '#EAEAE7',
    borderWidth: 1,
    borderColor: colors.borderStrong,
  },
  lockDot: { width: 10, height: 10, borderRadius: 5 },
  lockNoticeText: { fontSize: 12, color: colors.ink, flex: 1 },
  lockNoticeBold: { fontWeight: '800' },
  list: { paddingHorizontal: space.lg, paddingTop: space.sm, paddingBottom: space.lg },
  listHeader: { ...type.label, marginBottom: space.sm },
  empty: { paddingVertical: space.xxl, gap: space.xs, alignItems: 'flex-start' },
  dock: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.paper,
    paddingTop: space.md,
    paddingBottom: space.md,
    gap: space.md,
  },
  lockedBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    paddingHorizontal: space.lg,
  },
  lockedTag: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 4,
  },
  lockedTagText: { color: '#FFFFFF', fontWeight: '900', fontSize: 12 },
  lockedBarText: { fontSize: 13, fontWeight: '700', color: colors.inkSecondary },
  searchWrap: {
    marginHorizontal: space.lg,
    height: 54,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingHorizontal: space.lg,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: colors.ink,
    backgroundColor: colors.surface,
  },
  input: { flex: 1, fontSize: 16, fontWeight: '600', color: colors.ink, paddingVertical: 0 },
});
