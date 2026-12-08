import { Feather } from '@expo/vector-icons';
import { useEffect, useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { ModeBadge } from '../components/ModeBadge';
import { KawaMascot } from '../components/mascot/KawaMascot';
import { StationPickerSheet } from '../components/StationPickerSheet';
import { TransitMap } from '../components/TransitMap';
import type { MapMarker } from '../components/map/mapHtml';
import { findStation, getStation } from '../data/stations';
import { refreshNow } from '../services/locationTask';
import { cancelTrip, requestTrip } from '../services/tripController';
import { useCommuteStore } from '../store/useCommuteStore';
import { colors, modeColors, space, tabular, type } from '../theme/tokens';
import type { Station, TripConfig } from '../types/transit';
import { formatDistanceParts, formatRadius, haversineDistance } from '../utils/haversine';
import { getRouteCoordinates, nearestIndexOnLeg } from '../utils/transitRouter';

function secondsAgo(ts: number | undefined, now: number): string {
  if (!ts) return 'menunggu GPS';
  const s = Math.max(0, Math.round((now - ts) / 1000));
  if (s < 60) return `${s} dtk lalu`;
  return `${Math.floor(s / 60)} mnt lalu`;
}

export function ActiveTrackingScreen() {
  const insets = useSafeAreaInsets();
  const trip = useCommuteStore((s) => s.activeTrip);
  const lastFix = useCommuteStore((s) => s.lastFix);
  const gpsStatus = useCommuteStore((s) => s.gpsStatus);
  const trackingMode = useCommuteStore((s) => s.trackingMode);
  const setActiveTab = useCommuteStore((s) => s.setActiveTab);
  const showSnackbar = useCommuteStore((s) => s.showSnackbar);

  const [now, setNow] = useState(() => Date.now());
  const [refreshing, setRefreshing] = useState(false);
  const [picking, setPicking] = useState(false);
  const [editingStopIndex, setEditingStopIndex] = useState<number | null>(null);
  const [cancelModalVisible, setCancelModalVisible] = useState(false);
  const [deleteStopTarget, setDeleteStopTarget] = useState<{ station: Station; index: number } | null>(null);
  const [isMapInteracting, setIsMapInteracting] = useState(false);

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 5000);
    return () => clearInterval(t);
  }, []);

  const stage = trip ? trip.stages[trip.stageIndex] : null;
  const target = stage ? getStation(stage.stationId) : null;
  const finalStation = trip ? getStation(trip.config.destinationId) : null;
  const distance = trip?.lastDistance ?? null;
  const { value, unit } = formatDistanceParts(distance);
  const inside = distance != null && stage != null && distance <= stage.radius;
  const progress =
    distance != null &&
    stage != null &&
    trip?.stageStartDistance &&
    trip.stageStartDistance > stage.radius
      ? Math.min(1, Math.max(0, (trip.stageStartDistance - distance) / (trip.stageStartDistance - stage.radius)))
      : 0;

  const legIds = stage?.legStationIds ?? [];
  const currentIdx = lastFix && legIds.length > 1 ? nearestIndexOnLeg(legIds, lastFix) : 0;
  const upcoming = useMemo(() => (trip ? trip.stages.slice(trip.stageIndex + 1) : []), [trip]);

  // Map markers & polyline rute aktif (dengan penanda Transit & Asal)
  const mapMarkers: MapMarker[] = useMemo(() => {
    if (!stage || !target) return [];
    const list: MapMarker[] = [];

    // Jika ada stasiun asal perjalanan awal
    const originSt = findStation(trip?.config.originId);
    if (originSt && trip?.stageIndex === 0) {
      list.push({
        lat: originSt.lat,
        lng: originSt.lng,
        title: `Titik Berangkat: ${originSt.name}`,
        subtitle: `${originSt.mode} · ${originSt.line}`,
        isOrigin: true,
      });
    }

    // Target saat ini
    const trigMode = stage.triggerMode ?? 'distance';
    const offset = stage.stationOffset ?? 1;
    list.push({
      lat: target.lat,
      lng: target.lng,
      title: stage.kind === 'transit' ? `Stasiun Transit: ${target.name}` : `Tujuan: ${target.name}`,
      subtitle: `${stage.mode} · ${
        trigMode === 'station'
          ? `${offset} stasiun sebelumnya`
          : `Radius ${formatRadius(stage.radius)}`
      }`,
      mode: stage.mode,
      radius: stage.radius,
      isTransfer: stage.kind === 'transit',
      stopNumber: stage.stopNumber ?? (trip?.stageIndex ?? 0) + 1,
    });

    // Jika mode stasiun, tambahkan marker stasiun pemicu
    if (trigMode === 'station' && stage.triggerStationId) {
      const triggerSt = findStation(stage.triggerStationId);
      if (triggerSt) {
        list.push({
          lat: triggerSt.lat,
          lng: triggerSt.lng,
          title: `Alarm Bunyi di: ${triggerSt.name}`,
          subtitle: `${offset} stasiun sblm ${target.name}`,
          mode: triggerSt.mode,
          isTransfer: true,
        });
      }
    }

    upcoming.forEach((u, i) => {
      const s = findStation(u.stationId);
      if (s) {
        list.push({
          lat: s.lat,
          lng: s.lng,
          title: u.kind === 'transit' ? `Stasiun Transit: ${s.name}` : `Tujuan ${u.stopNumber ?? i + 2}: ${s.name}`,
          subtitle: `${u.mode} · ${u.kind === 'transit' ? 'Transit ganti rangkaian' : 'Tujuan berikutnya'}`,
          mode: u.mode,
          isTransfer: u.kind === 'transit',
          stopNumber: u.stopNumber ?? (trip?.stageIndex ?? 0) + i + 2,
        });
      }
    });

    return list;
  }, [stage, target, trip?.config.originId, trip?.stageIndex, upcoming]);

  const mapPolyline = useMemo(() => {
    if (!trip) return [];
    const originId = trip.config.originId;
    const destIds = trip.config.destinations?.map((d) => d.stationId) ?? [trip.config.destinationId];
    return getRouteCoordinates(originId, destIds, null);
  }, [trip]);

  if (!trip || !stage || !target || !finalStation) {
    return (
      <View style={[styles.root, styles.emptyRoot, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
        <View style={styles.emptyCard}>
          <View style={styles.emptyIconCircle}>
            <Feather name="navigation" size={32} color={colors.ink} />
          </View>
          <Text style={styles.emptyTitle}>Belum Ada Perjalanan Aktif</Text>
          <Text style={styles.emptySubtitle}>
            Pilih titik awal dan stasiun atau halte tujuan Anda di Beranda untuk menyalakan alarm geofencing.
          </Text>
          <Pressable
            onPress={() => setActiveTab('home')}
            style={styles.emptyGoBtn}
            accessibilityRole="button"
          >
            <Feather name="plus-circle" size={16} color={colors.onInk} />
            <Text style={styles.emptyGoBtnText}>Rencanakan Rute di Beranda</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await refreshNow();
    } catch {
      Alert.alert('GPS belum siap', 'Pastikan lokasi aktif lalu coba lagi.');
    } finally {
      setRefreshing(false);
    }
  };

  const onCancel = () => {
    setCancelModalVisible(true);
  };

  const handleAddMultipleDestination = (s: Station) => {
    setPicking(false);
    const existing = trip.config.destinations ?? [{ stationId: trip.config.destinationId, radius: trip.config.radius }];
    if (existing.some((d) => d.stationId === s.id)) {
      Alert.alert('Sudah dipilih', `${s.name} sudah ada dalam daftar tujuan Anda.`);
      return;
    }
    const updated = [...existing, { stationId: s.id, radius: trip.config.radius }];
    
    // Urutkan rute tujuan berdasarkan jarak dari titik awal keberangkatan
    const originStation = findStation(trip.config.originId);
    const refPoint = originStation ? { lat: originStation.lat, lng: originStation.lng } : lastFix;
    if (refPoint && updated.length > 1) {
      updated.sort((a, b) => {
        const stA = findStation(a.stationId);
        const stB = findStation(b.stationId);
        if (!stA || !stB) return 0;
        return haversineDistance(refPoint, stA) - haversineDistance(refPoint, stB);
      });
    }

    const newConfig: TripConfig = {
      ...trip.config,
      destinationId: updated[updated.length - 1].stationId,
      destinations: updated,
    };
    requestTrip(newConfig);
    showSnackbar(`Tujuan ${s.name} berhasil ditambahkan.`, 'success');
  };

  const handleEditDestination = (s: Station) => {
    if (editingStopIndex === null) return;
    const targetIdx = editingStopIndex;
    setEditingStopIndex(null);

    const existing = trip.config.destinations ?? [{ stationId: trip.config.destinationId, radius: trip.config.radius }];
    if (existing.some((d, idx) => idx !== targetIdx && d.stationId === s.id)) {
      Alert.alert('Sudah dipilih', `${s.name} sudah ada dalam daftar tujuan Anda.`);
      return;
    }

    const updated = existing.map((d, idx) =>
      idx === targetIdx ? { ...d, stationId: s.id } : d,
    );

    const originStation = findStation(trip.config.originId);
    const refPoint = originStation ? { lat: originStation.lat, lng: originStation.lng } : lastFix;
    if (refPoint && updated.length > 1) {
      updated.sort((a, b) => {
        const stA = findStation(a.stationId);
        const stB = findStation(b.stationId);
        if (!stA || !stB) return 0;
        return haversineDistance(refPoint, stA) - haversineDistance(refPoint, stB);
      });
    }

    const newConfig: TripConfig = {
      ...trip.config,
      destinationId: updated[updated.length - 1].stationId,
      destinations: updated,
    };
    requestTrip(newConfig);
    showSnackbar(`Tujuan berhasil diubah ke ${s.name}.`, 'success');
  };

  const handleRemoveDestinationByIndex = (indexToRemove: number) => {
    const existing = trip.config.destinations ?? [{ stationId: trip.config.destinationId, radius: trip.config.radius }];
    if (existing.length <= 1) {
      Alert.alert('Tidak dapat dihapus', 'Perjalanan harus memiliki minimal 1 tujuan.');
      return;
    }
    const removedStation = findStation(existing[indexToRemove]?.stationId);
    const updated = existing.filter((_, idx) => idx !== indexToRemove);
    const newConfig: TripConfig = {
      ...trip.config,
      destinationId: updated[updated.length - 1].stationId,
      destinations: updated,
    };
    requestTrip(newConfig);
    showSnackbar(`Tujuan ${removedStation?.name ?? ''} berhasil dihapus.`, 'success');
  };

  const stageLabel =
    stage.kind === 'final'
      ? stage.totalStops && stage.totalStops > 1
        ? `Tujuan Akhir (${stage.totalStops}/${stage.totalStops})`
        : 'Tujuan Akhir'
      : stage.kind === 'stop'
        ? `Tujuan ${stage.stopNumber ?? 1} dari ${stage.totalStops ?? 2}`
        : `Tahap Transit (${trip.stageIndex + 1}/${trip.stages.length})`;

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      {/* Status Bar Aplikasi */}
      {stage.kind !== 'final' && (
        <View style={styles.topBar}>
          <View style={{ flex: 1 }} />
          <Text style={[type.caption, tabular]}>{stageLabel}</Text>
        </View>
      )}

      <ScrollView
        contentContainerStyle={styles.scroll}
        nestedScrollEnabled
        scrollEnabled={!isMapInteracting}
      >
        {/* Peta Rute Langsung (Hanya rute titik lokasi sampai lokasi tujuan) */}
        <TransitMap
          markers={mapMarkers}
          routePolyline={mapPolyline}
          routeColor={modeColors[stage.mode]}
          showNetworkLines={false}
          showAllStations={false}
          height={220}
          onTouchInteractionChange={setIsMapInteracting}
        />

        {/* Target Saat Ini */}
        <View style={styles.targetBlock}>
          <Text style={type.label}>
            {stage.kind === 'transit' ? 'Transit di' : stage.kind === 'stop' ? 'Tujuan Berikutnya' : 'Menuju'}
          </Text>
          <Text style={styles.targetName} numberOfLines={2}>
            {target.name}
          </Text>
          <View style={styles.inline}>
            <ModeBadge mode={stage.mode} />
            <Text style={type.caption}>{stage.lineName}</Text>
          </View>
        </View>

        {/* Angka Sisa Jarak / Estimasi Terowongan */}
        <View style={[styles.distanceBlock, { borderTopColor: modeColors[stage.mode] }]}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Text style={type.label}>
              {trip.trackingStatusUI === 'TUNNEL_ESTIMATION' ? 'Estimasi Waktu Tiba (Terowongan)' : 'Sisa Jarak'}
            </Text>
            {trip.trackingStatusUI && (
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 4,
                  backgroundColor:
                    trip.trackingStatusUI === 'GPS_ACTIVE'
                      ? `${modeColors[stage.mode]}18`
                      : trip.trackingStatusUI === 'TUNNEL_ESTIMATION'
                        ? '#FEF3C7'
                        : '#FEE2E2',
                  paddingHorizontal: 7,
                  paddingVertical: 2,
                  borderRadius: 12,
                }}
              >
                <View
                  style={{
                    width: 6,
                    height: 6,
                    borderRadius: 3,
                    backgroundColor:
                      trip.trackingStatusUI === 'GPS_ACTIVE'
                        ? modeColors[stage.mode]
                        : trip.trackingStatusUI === 'TUNNEL_ESTIMATION'
                          ? '#D97706'
                          : '#DC2626',
                  }}
                />
                <Text
                  style={{
                    fontSize: 10,
                    fontWeight: '700',
                    color:
                      trip.trackingStatusUI === 'GPS_ACTIVE'
                        ? modeColors[stage.mode]
                        : trip.trackingStatusUI === 'TUNNEL_ESTIMATION'
                          ? '#B45309'
                          : '#B91C1C',
                  }}
                >
                  {trip.trackingStatusUI === 'GPS_ACTIVE'
                    ? 'GPS AKTIF'
                    : trip.trackingStatusUI === 'TUNNEL_ESTIMATION'
                      ? 'MODE TEROWONGAN'
                      : 'GPS LEMAH'}
                </Text>
              </View>
            )}
          </View>

          {trip.trackingStatusUI === 'TUNNEL_ESTIMATION' && trip.tunnelRemainingSeconds != null ? (
            <View style={styles.distanceRow}>
              <Text style={styles.distanceValue} numberOfLines={1}>
                {Math.floor(trip.tunnelRemainingSeconds / 60)}:
                {String(trip.tunnelRemainingSeconds % 60).padStart(2, '0')}
              </Text>
              <Text style={styles.distanceUnit}>menit (ETA)</Text>
            </View>
          ) : (
            <View style={styles.distanceRow}>
              <Text style={styles.distanceValue} numberOfLines={1}>
                {value}
              </Text>
              <Text style={styles.distanceUnit}>{unit}</Text>
            </View>
          )}

          <View style={styles.progressTrack}>
            <View
              style={[
                styles.progressFill,
                { width: `${progress * 100}%`, backgroundColor: modeColors[stage.mode] },
              ]}
            />
          </View>
          <View style={styles.statusRow}>
            <View style={[styles.radiusPill, inside && styles.radiusPillInside]}>
              <Feather name="bell" size={13} color={inside ? colors.onInk : colors.ink} />
              <Text style={[styles.radiusText, inside && { color: colors.onInk }]}>
                {inside
                  ? 'Dalam Radius!'
                  : trip.trackingStatusUI === 'TUNNEL_ESTIMATION'
                    ? 'Alarm bunyi saat sisa ≤ 90 dtk'
                    : stage.triggerMode === 'station' && stage.triggerStationId
                      ? `Alarm di ${findStation(stage.triggerStationId)?.name ?? `${stage.stationOffset} stasiun sblmnya`}`
                      : `Alarm berbunyi ≤ ${formatRadius(stage.radius)}`}
              </Text>
            </View>
            <Pressable
              onPress={onRefresh}
              disabled={refreshing}
              hitSlop={10}
              style={styles.inline}
              accessibilityLabel="Perbarui lokasi sekarang"
            >
              <Feather name="refresh-cw" size={13} color={colors.inkSecondary} />
              <Text style={[type.caption, tabular]}>
                {refreshing ? 'Memperbarui…' : secondsAgo(lastFix?.timestamp, now)}
              </Text>
            </Pressable>
          </View>
          <Text style={[type.caption, tabular]}>
            {trip.trackingStatusUI === 'TUNNEL_ESTIMATION'
              ? 'Estimasi hitung mundur aktif di bawah tanah MRT'
              : `Cek GPS tiap ${Math.round(trip.pollIntervalMs / 1000)} dtk${
                  trip.trackingStatusUI === 'GPS_WEAK' ? ' · akurasi > 100m' : ''
                }${trackingMode === 'foreground' ? ' · biarkan Kawalin tetap terbuka' : ''}`}
          </Text>
        </View>

        {/* ── Sahabat Perjalanan Kawa ─────────────────────────── */}
        <View style={styles.kawaCompanionCard}>
          <KawaMascot
            expression={
              gpsStatus === 'weak' || gpsStatus === 'off'
                ? 'confused'
                : inside
                  ? 'shouting'
                  : distance != null && distance <= stage.radius * 2
                    ? 'wake_up'
                    : 'alarm_active'
            }
            size={84}
            showSpeechBubble
            customText={
              gpsStatus === 'weak' || gpsStatus === 'off'
                ? 'Sinyal GPS agak lemah, aku terus mencari posisimu...'
                : inside
                  ? `Awas! ${target.name} sudah dekat! Bersiap turun ya!`
                  : distance != null && distance <= stage.radius * 2
                    ? `Bangun! Sebentar lagi sampai di ${target.name}, jangan sampai kelewatan!`
                    : `Siap! Aku akan menemanimu sampai ${target.name}.`
            }
          />
        </View>

        {/* Garis Progres Titik Stasiun & Halte */}
        {legIds.length > 1 && (
          <View style={styles.timeline}>
            {legIds.map((id, i) => {
              const s = getStation(id);
              const isTarget = i === legIds.length - 1;
              const passed = i < currentIdx;
              const isCurrent = i === currentIdx && !isTarget;
              const lineColor = i < currentIdx ? colors.ink : colors.border;
              return (
                <View key={id} style={styles.tlRow}>
                  <View style={styles.tlRail}>
                    {i > 0 && (
                      <View
                        style={[
                          styles.tlLine,
                          styles.tlLineTop,
                          { backgroundColor: i <= currentIdx ? colors.ink : colors.border },
                        ]}
                      />
                    )}
                    {!isTarget && (
                      <View
                        style={[styles.tlLine, styles.tlLineBottom, { backgroundColor: lineColor }]}
                      />
                    )}
                    {isTarget ? (
                      <View style={[styles.tlTarget, { backgroundColor: modeColors[stage.mode] }]}>
                        <Feather name="bell" size={12} color={colors.onInk} />
                      </View>
                    ) : (
                      <View
                        style={[
                          styles.tlDot,
                          passed && styles.tlDotPassed,
                          isCurrent && styles.tlDotCurrent,
                        ]}
                      />
                    )}
                  </View>
                  <Text
                    style={[
                      styles.tlName,
                      passed && { color: colors.inkMuted },
                      (isCurrent || isTarget) && { fontWeight: '800', color: colors.ink },
                    ]}
                    numberOfLines={1}
                  >
                    {s.name}
                  </Text>
                </View>
              );
            })}
          </View>
        )}

        {stage.nextHint && (
          <View style={styles.hint}>
            <Feather name="repeat" size={15} color={colors.ink} />
            <Text style={[type.body, { flex: 1 }]}>Setelah turun: {stage.nextHint}</Text>
          </View>
        )}

        {/* Daftar Seluruh Tujuan Rute (Multiple Destinations) */}
        <View style={styles.upcoming}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Text style={type.label}>
              Daftar Tujuan ({trip.config.destinations?.length ?? 1})
            </Text>
          </View>

          {(trip.config.destinations ?? [{ stationId: trip.config.destinationId, radius: trip.config.radius }]).map(
            (d, i) => {
              const st = findStation(d.stationId);
              if (!st) return null;
              const isCurrentStop = target.id === st.id;
              const isMulti = (trip.config.destinations?.length ?? 1) > 1;

              return (
                <View
                  key={`${d.stationId}-${i}`}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: space.sm,
                    backgroundColor: isCurrentStop ? '#F4F4F2' : colors.surface,
                    borderWidth: 1,
                    borderColor: isCurrentStop ? modeColors[st.mode] : colors.border,
                    borderRadius: 6,
                  }}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
                    <View
                      style={{
                        width: 20,
                        height: 20,
                        borderRadius: 10,
                        backgroundColor: modeColors[st.mode],
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Text style={{ color: '#FFFFFF', fontSize: 10, fontWeight: '900' }}>{i + 1}</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[type.body, { fontWeight: '700' }]} numberOfLines={1}>
                        {st.name}
                      </Text>
                      <Text style={type.caption}>
                        {st.mode} · Radius {formatRadius(d.radius)}
                        {isCurrentStop ? ' · (Menuju ke sini)' : ''}
                      </Text>
                    </View>
                  </View>

                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <Pressable
                      onPress={() => setEditingStopIndex(i)}
                      hitSlop={10}
                      style={{ padding: 4 }}
                      accessibilityLabel={`Ubah tujuan ${st.name}`}
                    >
                      <Feather name="edit-2" size={15} color={colors.inkSecondary} />
                    </Pressable>

                    {isMulti && (
                      <Pressable
                        onPress={() => setDeleteStopTarget({ station: st, index: i })}
                        hitSlop={10}
                        style={{ padding: 4 }}
                        accessibilityLabel={`Hapus tujuan ${st.name}`}
                      >
                        <Feather name="trash-2" size={16} color={colors.inkMuted} />
                      </Pressable>
                    )}
                  </View>
                </View>
              );
            },
          )}
        </View>
      </ScrollView>

      {/* Aksi di Zona Bawah: Batalkan Alarm di kiri (ukuran sekunder), Tambah Tujuan di kanan (ukuran utama) */}
      <View style={styles.actions}>
        <Pressable
          onPress={onCancel}
          style={({ pressed }) => [styles.cancelBtn, pressed && styles.cancelPressed]}
          accessibilityRole="button"
        >
          <Text style={styles.cancelText}>Batalkan Alarm</Text>
        </Pressable>
        <Pressable
          onPress={() => setPicking(true)}
          style={({ pressed }) => [styles.addStopBtn, pressed && { opacity: 0.88 }]}
          accessibilityRole="button"
        >
          <Feather name="plus-circle" size={18} color={colors.onInk} />
          <Text style={styles.addStopText}>Tambah Tujuan</Text>
        </Pressable>
      </View>

      <StationPickerSheet
        visible={picking}
        currentDestinationId={trip.config.destinationId}
        excludeIds={[
          ...(trip.config.originId ? [trip.config.originId] : []),
          ...(trip.config.destinations?.map((d) => d.stationId) ?? [trip.config.destinationId]),
        ]}
        allowedMode={stage.mode}
        title="Tambah Tujuan Baru"
        subtitle={`Pilih stasiun / halte ${stage.mode} untuk ditambahkan`}
        onClose={() => setPicking(false)}
        onSelect={handleAddMultipleDestination}
      />

      {/* Sheet Edit Tujuan Tertentu */}
      <StationPickerSheet
        visible={editingStopIndex !== null}
        currentDestinationId={
          editingStopIndex !== null
            ? (trip.config.destinations ?? [{ stationId: trip.config.destinationId, radius: trip.config.radius }])[editingStopIndex]?.stationId
            : undefined
        }
        excludeIds={[
          ...(trip.config.originId ? [trip.config.originId] : []),
          ...(trip.config.destinations ?? [{ stationId: trip.config.destinationId, radius: trip.config.radius }])
            .filter((_, idx) => idx !== editingStopIndex)
            .map((d) => d.stationId),
        ]}
        allowedMode={stage.mode}
        title="Ubah Stasiun / Halte Tujuan"
        subtitle={`Pilih stasiun / halte ${stage.mode} pengganti`}
        onClose={() => setEditingStopIndex(null)}
        onSelect={handleEditDestination}
      />

      {/* Dialog Konfirmasi Batalkan Alarm */}
      <ConfirmDialog
        visible={cancelModalVisible}
        title="Batalkan Alarm?"
        message={`Alarm perjalanan menuju ${finalStation?.name ?? 'tujuan'} akan dimatikan.`}
        confirmText="Batalkan Alarm"
        cancelText="Lanjutkan Perjalanan"
        isDestructive
        icon="bell-off"
        onConfirm={() => {
          setCancelModalVisible(false);
          cancelTrip();
          showSnackbar('Alarm perjalanan berhasil dibatalkan.', 'info');
          setActiveTab('home');
        }}
        onCancel={() => setCancelModalVisible(false)}
      />

      {/* Dialog Konfirmasi Hapus Tujuan Tertentu di Tracking */}
      <ConfirmDialog
        visible={!!deleteStopTarget}
        title="Hapus Tujuan?"
        message={`Hapus ${deleteStopTarget?.station.name ?? 'tujuan'} dari rangkaian perjalanan?`}
        confirmText="Hapus"
        cancelText="Batal"
        isDestructive
        icon="trash-2"
        onConfirm={() => {
          if (deleteStopTarget) {
            handleRemoveDestinationByIndex(deleteStopTarget.index);
          }
          setDeleteStopTarget(null);
        }}
        onCancel={() => setDeleteStopTarget(null)}
      />
    </View>
  );
}

const DOT = 12;

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.paper },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
  },
  liveTag: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  liveDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.brandAction },
  liveText: { fontSize: 13, fontWeight: '800', color: colors.brandAction, letterSpacing: 0.3 },
  scroll: { paddingBottom: space.xl, gap: space.md },
  targetBlock: { paddingHorizontal: space.lg, gap: 6 },
  targetName: { fontSize: 32, lineHeight: 36, fontWeight: '900', letterSpacing: -1.2, color: colors.ink },
  inline: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  distanceBlock: {
    marginHorizontal: space.lg,
    gap: space.sm,
    paddingVertical: space.md,
    borderTopWidth: 2,
    borderTopColor: colors.brand,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  kawaCompanionCard: {
    marginHorizontal: space.lg,
    paddingVertical: space.sm,
    paddingHorizontal: space.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    alignItems: 'center',
  },
  distanceRow: { flexDirection: 'row', alignItems: 'flex-end', gap: space.xs },
  distanceValue: {
    fontSize: 40,
    fontWeight: '800',
    color: colors.ink,
    paddingRight: 4,
    paddingVertical: 2,
    ...tabular,
  },
  distanceUnit: { fontSize: 18, fontWeight: '800', color: colors.inkSecondary, marginBottom: 3 },
  progressTrack: { height: 6, backgroundColor: colors.border, borderRadius: 3, overflow: 'hidden' },
  progressFill: { height: 6 },
  statusRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  radiusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 28,
    paddingHorizontal: 10,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface,
  },
  radiusPillInside: { backgroundColor: colors.active, borderColor: colors.active },
  radiusText: { fontSize: 13, fontWeight: '700', color: colors.ink, ...tabular },
  timeline: { paddingHorizontal: space.lg, paddingVertical: space.xs },
  tlRow: { flexDirection: 'row', alignItems: 'center', height: 40, gap: space.md },
  tlRail: { width: 24, height: '100%', alignItems: 'center', justifyContent: 'center' },
  tlLine: { position: 'absolute', width: 2, left: 11 },
  tlLineTop: { top: 0, height: '50%' },
  tlLineBottom: { bottom: 0, height: '50%' },
  tlDot: {
    width: DOT,
    height: DOT,
    borderRadius: DOT / 2,
    borderWidth: 2,
    borderColor: colors.borderStrong,
    backgroundColor: colors.paper,
  },
  tlDotPassed: { backgroundColor: colors.ink, borderColor: colors.ink, width: 8, height: 8 },
  tlDotCurrent: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 4,
    borderColor: colors.ink,
    backgroundColor: colors.surface,
  },
  tlTarget: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  tlName: { ...type.body, color: colors.inkSecondary, flexShrink: 1 },
  tlHere: { ...type.caption, fontSize: 12, marginLeft: 'auto' },
  hint: {
    marginHorizontal: space.lg,
    flexDirection: 'row',
    gap: space.sm,
    alignItems: 'flex-start',
    padding: space.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 6,
    backgroundColor: colors.surface,
  },
  upcoming: { marginHorizontal: space.lg, gap: space.sm },
  actions: {
    flexDirection: 'row',
    gap: space.sm,
    paddingHorizontal: space.lg,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  cancelBtn: {
    flex: 1,
    height: 56,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.xs,
  },
  cancelPressed: { backgroundColor: '#FEE2E2', borderColor: colors.brand },
  cancelText: { fontSize: 14, fontWeight: '700', color: colors.ink },
  addStopBtn: {
    flex: 1.3,
    height: 56,
    borderRadius: 8,
    backgroundColor: colors.brand,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
  },
  addStopText: { fontSize: 15, fontWeight: '800', color: colors.onInk },
  emptyRoot: {
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: space.lg,
  },
  emptyCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: space.xl,
    alignItems: 'center',
    gap: space.md,
    maxWidth: 340,
    width: '100%',
  },
  emptyIconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.paper,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: colors.ink,
    textAlign: 'center',
  },
  emptySubtitle: {
    fontSize: 13,
    color: colors.inkSecondary,
    textAlign: 'center',
    lineHeight: 18,
  },
  emptyGoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
    backgroundColor: colors.brand,
    paddingVertical: 12,
    paddingHorizontal: space.lg,
    borderRadius: 8,
    width: '100%',
    marginTop: 6,
  },
  emptyGoBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.onInk,
  },
});
