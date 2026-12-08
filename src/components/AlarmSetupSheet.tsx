import { Feather } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { STATIONS, findStation } from '../data/stations';
import { SOUND_MODE_LABELS, previewAlarm } from '../services/alarmService';
import { useCommuteStore } from '../store/useCommuteStore';
import { colors, space, tabular, type } from '../theme/tokens';
import type {
  AlarmTriggerMode,
  RadiusOption,
  SavedCommute,
  SoundMode,
  Station,
  StationOffsetOption,
  TripConfig,
} from '../types/transit';
import { formatDistance, formatRadius, haversineDistance } from '../utils/haversine';
import {
  buildAlarmStages,
  getOffsetStation,
  getStationHopDistance,
  nearestStation,
  planRoute,
} from '../utils/transitRouter';
import { ModeBadge } from './ModeBadge';
import { MrtUndergroundNotice, getMrtUndergroundNames } from './MrtUndergroundNotice';
import { RouteSummary } from './RouteSummary';
import { SegmentedControl } from './SegmentedControl';
import { ToggleSwitch } from './ToggleSwitch';

type SaveChoice = 'none' | SavedCommute['label'];

interface Props {
  visible: boolean;
  destination: Station | null;
  initialOriginId?: string | null;
  onClose: () => void;
  onActivate: (config: TripConfig, saveAs: SavedCommute['label'] | null) => void;
}

const RADIUS_OPTIONS: { value: RadiusOption; label: string }[] = [
  { value: 500, label: '500 m' },
  { value: 1000, label: '1 km' },
  { value: 2000, label: '2 km' },
];

const STATION_OFFSET_OPTIONS: { value: StationOffsetOption; label: string }[] = [
  { value: 1, label: '1 Stasiun' },
  { value: 2, label: '2 Stasiun' },
  { value: 3, label: '3 Stasiun' },
];

const TRIGGER_MODE_OPTIONS: { value: AlarmTriggerMode; label: string; icon: 'map-pin' | 'disc' }[] = [
  { value: 'distance', label: 'Radius Jarak', icon: 'disc' },
  { value: 'station', label: 'Stasiun Sebelumnya', icon: 'map-pin' },
];

const SOUND_OPTIONS: { value: SoundMode; label: string; icon: 'volume-2' | 'smartphone' }[] = [
  { value: 'sound', label: 'Suara + Getar', icon: 'volume-2' },
  { value: 'vibrate', label: 'Getar Saja', icon: 'smartphone' },
];

function AlarmSetupContent({
  destination,
  initialOriginId,
  onClose,
  onActivate,
}: {
  destination: Station;
  initialOriginId?: string | null;
  onClose: () => void;
  onActivate: (config: TripConfig, saveAs: SavedCommute['label'] | null) => void;
}) {
  const insets = useSafeAreaInsets();
  const lastFix = useCommuteStore((s) => s.lastFix);
  const selectedSoundId = useCommuteStore((s) => s.selectedSoundId);
  const customSounds = useCommuteStore((s) => s.customSounds);
  const selectedCustomUri = useMemo(
    () => customSounds.find((c) => c.id === selectedSoundId)?.uri ?? null,
    [customSounds, selectedSoundId],
  );

  const [originId, setOriginId] = useState<string | null>(() => {
    if (initialOriginId && initialOriginId !== destination.id) return initialOriginId;
    if (lastFix) {
      const near = nearestStation(lastFix, STATIONS.filter((s) => s.id !== destination.id));
      return near?.station.id ?? null;
    }
    return null;
  });
  const [originIsNearest, setOriginIsNearest] = useState(() => {
    if (initialOriginId && initialOriginId !== destination.id) return false;
    return !!lastFix;
  });
  const [pickingOrigin, setPickingOrigin] = useState(false);
  const [triggerMode, setTriggerMode] = useState<AlarmTriggerMode>('distance');
  const [stationOffset, setStationOffset] = useState<StationOffsetOption>(1);
  const [radius, setRadius] = useState<RadiusOption>(1000);
  const [soundMode, setSoundMode] = useState<SoundMode>('sound');
  const [autoTransit, setAutoTransit] = useState(true);
  const [saveAs, setSaveAs] = useState<SaveChoice>('none');

  const origin = findStation(originId);
  const route = useMemo(
    () => (originId && destination ? planRoute(originId, destination.id) : null),
    [originId, destination],
  );
  const needsTransit = (route?.transfers.length ?? 0) > 0;

  const config = useMemo<TripConfig>(
    () => ({
      originId,
      destinationId: destination.id,
      radius,
      triggerMode,
      stationOffset,
      soundMode,
      soundId: selectedSoundId,
      customSoundUri: selectedCustomUri,
      autoTransit: needsTransit && autoTransit,
    }),
    [
      destination.id,
      originId,
      radius,
      triggerMode,
      stationOffset,
      soundMode,
      selectedSoundId,
      selectedCustomUri,
      autoTransit,
      needsTransit,
    ],
  );

  const stages = useMemo(() => buildAlarmStages(config, route), [config, route]);
  const adjusted = stages.find((s) => s.radius < radius);

  const originChoices = useMemo(() => {
    const pool = STATIONS.filter((s) => s.id !== destination.id);
    if (!lastFix) return pool;
    return [...pool].sort((a, b) => haversineDistance(lastFix, a) - haversineDistance(lastFix, b));
  }, [lastFix, destination.id]);

  const transitNames = stages.filter((s) => s.kind === 'transit').map((s) => findStation(s.stationId)?.name);
  const mrtUndergroundNames = useMemo(() => {
    const ids: (string | null | undefined)[] = [
      originId,
      destination.id,
      ...(route?.legs.flatMap((l) => l.stationIds) ?? []),
    ];
    return getMrtUndergroundNames(ids);
  }, [originId, destination.id, route]);

  return (
    <View style={styles.backdrop}>
      <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Tutup pengaturan alarm" />
      <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, space.lg) }]}>
        <View style={styles.handle} />
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" bounces={false}>
          {/* Tujuan */}
          <View style={styles.headerRow}>
            <View style={{ flex: 1, gap: 6 }}>
              <Text style={type.label}>Turun di</Text>
              <Text style={type.title} numberOfLines={2}>
                {destination.name}
              </Text>
              <View style={styles.inline}>
                <ModeBadge mode={destination.mode} />
                <Text style={type.caption}>{destination.line}</Text>
              </View>
            </View>
            <Pressable onPress={onClose} hitSlop={12} style={styles.close} accessibilityLabel="Tutup">
              <Feather name="x" size={22} color={colors.ink} />
            </Pressable>
          </View>

          {/* Asal */}
          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={type.label}>Dari</Text>
              <Text style={styles.originName} numberOfLines={1}>
                {origin ? `${origin.mode} ${origin.name}` : 'Belum dipilih'}
              </Text>
              {origin && originIsNearest && lastFix && (
                <Text style={[type.caption, tabular]}>Terdekat · {formatDistance(haversineDistance(lastFix, origin))} dari Anda</Text>
              )}
            </View>
            <Pressable
              onPress={() => setPickingOrigin((v) => !v)}
              style={styles.editBtn}
              accessibilityRole="button"
              accessibilityLabel="Ubah titik asal"
            >
              <Feather name={pickingOrigin ? 'chevron-up' : 'edit-2'} size={16} color={colors.ink} />
              <Text style={styles.editText}>{pickingOrigin ? 'Tutup' : 'Ubah'}</Text>
            </Pressable>
          </View>
          {pickingOrigin && (
            <View style={styles.originList}>
              <ScrollView nestedScrollEnabled style={{ maxHeight: 220 }}>
                {originChoices.map((s) => (
                  <Pressable
                    key={s.id}
                    onPress={() => {
                      setOriginId(s.id);
                      setOriginIsNearest(false);
                      setPickingOrigin(false);
                    }}
                    style={[styles.originItem, s.id === originId && styles.originItemActive]}
                  >
                    <ModeBadge mode={s.mode} />
                    <Text style={[type.body, { flex: 1 }]} numberOfLines={1}>
                      {s.name}
                    </Text>
                    {lastFix && <Text style={[type.caption, tabular]}>{formatDistance(haversineDistance(lastFix, s))}</Text>}
                  </Pressable>
                ))}
              </ScrollView>
            </View>
          )}

          {route && <RouteSummary route={route} />}

          {mrtUndergroundNames.length > 0 && (
            <MrtUndergroundNotice stationNames={mrtUndergroundNames} />
          )}

          {needsTransit && (
            <View style={styles.toggleRow}>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={type.heading}>Alarm Transit Otomatis</Text>
                <Text style={type.caption}>
                  {autoTransit
                    ? `${stages.length} tahap: bangunkan di ${transitNames.join(', ')}, lalu di ${destination.name}`
                    : `Hanya bunyi di ${destination.name}`}
                </Text>
              </View>
              <ToggleSwitch
                value={autoTransit}
                onValueChange={setAutoTransit}
                accessibilityLabel="Alarm transit otomatis"
              />
            </View>
          )}

          {/* Pengaturan Pemicu Alarm: Radius Jarak vs Stasiun Sebelumnya */}
          <View style={styles.section}>
            <Text style={type.label}>Pilihan Pengingat</Text>
            <SegmentedControl
              options={TRIGGER_MODE_OPTIONS}
              value={triggerMode}
              onChange={setTriggerMode}
              accessibilityLabel="Mode pemicu alarm"
            />

            {triggerMode === 'station' ? (
              (() => {
                const hopDist = getStationHopDistance(originId, destination.id);
                const availableOptions = STATION_OFFSET_OPTIONS.filter((opt) => opt.value < hopDist);
                const effectiveOffset =
                  availableOptions.length > 0 && !availableOptions.some((o) => o.value === stationOffset)
                    ? availableOptions[availableOptions.length - 1].value
                    : stationOffset;

                const offsetSt = getOffsetStation(
                  destination.id,
                  route?.legs.flatMap((l) => l.stationIds),
                  effectiveOffset,
                  originId,
                );

                return (
                  <View style={{ gap: space.xs, marginTop: space.xs }}>
                    {availableOptions.length > 0 ? (
                      <>
                        <Text style={type.caption}>Ingatkan sebelum tiba di tujuan:</Text>
                        <SegmentedControl
                          options={availableOptions}
                          value={effectiveOffset}
                          onChange={setStationOffset}
                          accessibilityLabel="Pilih stasiun sebelum tujuan"
                        />
                        {offsetSt ? (
                          <View style={styles.offsetHintBox}>
                            <Feather name="bell" size={12} color={colors.brand} />
                            <Text style={styles.offsetHintText}>
                              Alarm akan berbunyi di{' '}
                              <Text style={{ fontWeight: '800', color: colors.ink }}>
                                {offsetSt.mode === 'TJ' ? 'Halte' : 'Stasiun'} {offsetSt.name}
                              </Text>{' '}
                              ({effectiveOffset} stasiun sblm {destination.name})
                            </Text>
                          </View>
                        ) : null}
                      </>
                    ) : (
                      <View style={styles.offsetWarningBox}>
                        <Feather name="info" size={13} color="#B45309" />
                        <Text style={styles.offsetWarningText}>
                          Jarak ke {destination.name} hanya 1 stasiun dari titik berangkat. Gunakan mode <Text style={{ fontWeight: '800' }}>Radius Jarak</Text> untuk jarak sangat dekat.
                        </Text>
                      </View>
                    )}
                  </View>
                );
              })()
            ) : (
              <View style={{ gap: space.xs, marginTop: space.xs }}>
                <Text style={type.caption}>Bunyikan saat radius jarak tinggal:</Text>
                <SegmentedControl options={RADIUS_OPTIONS} value={radius} onChange={setRadius} accessibilityLabel="Radius alarm" />
                {adjusted && (
                  <Text style={[type.caption, tabular]}>
                    Antar-pemberhentian di {findStation(adjusted.stationId)?.name} cukup dekat, radius disesuaikan jadi {formatRadius(adjusted.radius)}.
                  </Text>
                )}
              </View>
            )}
          </View>

          {/* Mode suara */}
          <View style={styles.section}>
            <View style={styles.sectionHead}>
              <Text style={type.label}>Cara membangunkan</Text>
              <Pressable
                onPress={() => previewAlarm(soundMode, selectedSoundId, selectedCustomUri)}
                hitSlop={10}
                style={styles.inline}
                accessibilityLabel="Tes nada alarm"
              >
                <Feather name="play" size={13} color={colors.ink} />
                <Text style={styles.testText}>Tes</Text>
              </Pressable>
            </View>
            <SegmentedControl options={SOUND_OPTIONS} value={soundMode} onChange={setSoundMode} accessibilityLabel="Mode suara" />
            <Text style={type.caption}>{SOUND_MODE_LABELS[soundMode]?.hint ?? SOUND_MODE_LABELS['sound'].hint}</Text>
          </View>

          {/* Simpan */}
          {originId && (
            <View style={styles.section}>
              <Text style={type.label}>Simpan ke Rute Harian</Text>
              <SegmentedControl<SaveChoice>
                options={[
                  { value: 'none', label: 'Tidak' },
                  { value: 'Berangkat', label: 'Berangkat' },
                  { value: 'Pulang', label: 'Pulang' },
                ]}
                value={saveAs}
                onChange={setSaveAs}
                accessibilityLabel="Simpan ke rute harian"
              />
            </View>
          )}
        </ScrollView>

        <Pressable
          onPress={() => onActivate(config, saveAs === 'none' ? null : saveAs)}
          style={({ pressed }) => [styles.cta, pressed && { opacity: 0.85 }]}
          accessibilityRole="button"
        >
          <Feather name="bell" size={20} color={colors.onInk} />
          <Text style={styles.ctaText}>Aktifkan Alarm</Text>
        </Pressable>
      </View>
    </View>
  );
}

export function AlarmSetupSheet({ visible, destination, initialOriginId, onClose, onActivate }: Props) {
  if (!visible || !destination) return null;

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <AlarmSetupContent
        key={`${destination.id}-${initialOriginId ?? 'auto'}`}
        destination={destination}
        initialOriginId={initialOriginId}
        onClose={onClose}
        onActivate={onActivate}
      />
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(20,20,19,0.45)' },
  sheet: {
    maxWidth: 414,
    width: '100%',
    alignSelf: 'center',
    maxHeight: '92%',
    backgroundColor: colors.paper,
    borderTopLeftRadius: 14,
    borderTopRightRadius: 14,
    borderTopWidth: 1,
    borderColor: colors.border,
  },
  handle: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: colors.borderStrong, marginTop: space.sm },
  content: { padding: space.lg, gap: space.lg },
  headerRow: { flexDirection: 'row', alignItems: 'flex-start', gap: space.md },
  close: { width: 40, height: 40, borderRadius: 20, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface },
  inline: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    padding: space.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 6,
    backgroundColor: colors.surface,
  },
  originName: { ...type.heading, marginTop: 2 },
  editBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 36,
    paddingHorizontal: 12,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: colors.borderStrong,
  },
  editText: { fontSize: 14, fontWeight: '700', color: colors.ink },
  originList: { borderWidth: 1, borderColor: colors.border, borderRadius: 6, backgroundColor: colors.surface, marginTop: -space.sm },
  originItem: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.md, height: 48, borderBottomWidth: 1, borderBottomColor: colors.border },
  originItemActive: { backgroundColor: colors.paper },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    padding: space.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 6,
    backgroundColor: colors.surface,
  },
  section: { gap: space.sm },
  sectionHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  testText: { fontSize: 13, fontWeight: '700', color: colors.brand, textDecorationLine: 'underline' },
  offsetHintBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FEF3F2',
    borderWidth: 1,
    borderColor: '#FECDCA',
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 8,
    marginTop: 4,
  },
  offsetHintText: {
    fontSize: 12,
    color: colors.ink,
    flex: 1,
    lineHeight: 16,
  },
  offsetWarningBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: '#FDE68A',
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 8,
    marginTop: 4,
  },
  offsetWarningText: {
    fontSize: 12,
    color: '#92400E',
    flex: 1,
    lineHeight: 16,
  },
  cta: {
    marginHorizontal: space.lg,
    marginTop: space.sm,
    height: 60,
    borderRadius: 8,
    backgroundColor: colors.brand,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
  },
  ctaText: { color: colors.onInk, fontSize: 18, fontWeight: '800', letterSpacing: -0.2 },
});
