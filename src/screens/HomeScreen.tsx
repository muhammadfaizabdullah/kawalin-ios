import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AlarmSoundPickerSheet } from '../components/AlarmSoundPickerSheet';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { KawaMascot } from '../components/mascot/KawaMascot';
import { ModeBadge } from '../components/ModeBadge';
import { MrtUndergroundNotice, getMrtUndergroundNames } from '../components/MrtUndergroundNotice';
import { SegmentedControl } from '../components/SegmentedControl';
import { SaveAlarmModal } from '../components/SaveAlarmModal';
import { StationPickerSheet } from '../components/StationPickerSheet';
import { ToggleSwitch } from '../components/ToggleSwitch';
import { TransitMap } from '../components/TransitMap';
import type { MapMarker } from '../components/map/mapHtml';
import { findStation, stopTerm } from '../data/stations';
import { BUILTIN_ALARM_SOUNDS, SOUND_MODE_LABELS, previewAlarm } from '../services/alarmService';
import { toFix } from '../services/locationTask';
import { requestTrip } from '../services/tripController';
import { useCommuteStore } from '../store/useCommuteStore';
import { colors, modeColors, space, tabular, type } from '../theme/tokens';
import type {
  AlarmTriggerMode,
  DestinationTarget,
  RadiusOption,
  SoundMode,
  Station,
  StationOffsetOption,
  TransitMode,
  TripConfig,
} from '../types/transit';
import { formatDistance, formatRadius, haversineDistance } from '../utils/haversine';
import { ensureGpsOrPrompt } from '../utils/gpsGuard';
import {
  formatTriggerSummary,
  getOffsetStation,
  getRouteCoordinates,
  getStationHopDistance,
  nearestStation,
  planRoute,
} from '../utils/transitRouter';

const RADIUS_OPTIONS: { value: RadiusOption; label: string }[] = [
  { value: 500, label: '500m' },
  { value: 1000, label: '1km' },
  { value: 2000, label: '2km' },
];

const STATION_OFFSET_OPTIONS: { value: StationOffsetOption; label: string }[] = [
  { value: 1, label: '1 Stasiun' },
  { value: 2, label: '2 Stasiun' },
  { value: 3, label: '3 Stasiun' },
];

const TRIGGER_MODE_OPTIONS: { value: AlarmTriggerMode; label: string; icon: 'map-pin' | 'disc' }[] = [
  { value: 'distance', label: 'Radius', icon: 'disc' },
  { value: 'station', label: 'Stasiun', icon: 'map-pin' },
];

const SOUND_OPTIONS: { value: SoundMode; label: string; icon: 'volume-2' | 'smartphone' }[] = [
  { value: 'sound', label: 'Suara + Getar', icon: 'volume-2' },
  { value: 'vibrate', label: 'Getar Saja', icon: 'smartphone' },
];

const POPULAR_STATION_IDS = [
  'krl-manggarai',
  'krl-sudirman',
  'mrt-bundaran-hi',
  'mrt-blok-m',
  'krl-bekasi',
  'krl-bogor',
];

export function HomeScreen() {
  const insets = useSafeAreaInsets();
  const gpsStatus = useCommuteStore((s) => s.gpsStatus);
  const lastFix = useCommuteStore((s) => s.lastFix);
  const savedCommutes = useCommuteStore((s) => s.savedCommutes);
  const defaultRadius = useCommuteStore((s) => s.defaultRadius);
  const defaultSoundMode = useCommuteStore((s) => s.defaultSoundMode);
  const showSnackbar = useCommuteStore((s) => s.showSnackbar);

  // Titik Berangkat & Tujuan dari Store (Persisted agar tidak ter-reset saat navigasi)
  const originId = useCommuteStore((s) => s.plannerOriginId);
  const setOriginId = useCommuteStore((s) => s.setPlannerOriginId);
  const destinations = useCommuteStore((s) => s.plannerDestinations);
  const setDestinations = useCommuteStore((s) => s.setPlannerDestinations);
  const resetPlanner = useCommuteStore((s) => s.resetPlanner);

  // Pilihan Nada Alarm & Custom Sounds
  const selectedSoundId = useCommuteStore((s) => s.selectedSoundId);
  const customSounds = useCommuteStore((s) => s.customSounds);
  const [soundPickerOpen, setSoundPickerOpen] = useState(false);

  // Preferensi Alarm
  const [soundMode, setSoundMode] = useState<SoundMode>(
    defaultSoundMode === 'vibrate' ? 'vibrate' : 'sound',
  );
  const [autoTransit, setAutoTransit] = useState(true);

  // Modal Picker & Save & Confirmations
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickingFor, setPickingFor] = useState<'origin' | 'destination'>('destination');
  const [saveModalOpen, setSaveModalOpen] = useState(false);
  const [deleteStationTarget, setDeleteStationTarget] = useState<Station | null>(null);
  const [confirmStartTripVisible, setConfirmStartTripVisible] = useState(false);
  const [isMapInteracting, setIsMapInteracting] = useState(false);

  const selectedSoundMeta = useMemo(() => {
    const custom = customSounds.find((c) => c.id === selectedSoundId);
    if (custom) return { name: custom.name, isCustom: true, uri: custom.uri };
    const builtin = BUILTIN_ALARM_SOUNDS[selectedSoundId] ?? BUILTIN_ALARM_SOUNDS['chime_soft'];
    return { name: builtin.name, isCustom: false, uri: null };
  }, [selectedSoundId, customSounds]);

  // Ambil lokasi GPS saat pertama kali dibuka
  const locateOnce = useCallback(async (askPermission: boolean) => {
    const store = useCommuteStore.getState();
    let perm = await Location.getForegroundPermissionsAsync();
    if (!perm.granted && askPermission && perm.canAskAgain) {
      perm = await Location.requestForegroundPermissionsAsync();
    }
    if (!perm.granted) {
      store.setGpsStatus('off');
      return;
    }
    store.setGpsStatus('searching');
    try {
      const cur = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      store.setFix(toFix(cur));
      store.setGpsStatus((cur.coords.accuracy ?? 0) <= 50 ? 'ok' : 'weak');
    } catch {
      store.setGpsStatus('off');
    }
  }, []);

  useEffect(() => {
    locateOnce(false);
  }, [locateOnce]);

  // Stasiun terdekat dari GPS sebagai default asal (hanya aktif jika user sudah memilih tujuan atau originId manual)
  // Kecualikan stasiun yang sudah menjadi stasiun tujuan agar titik awal tidak otomatis sama dengan tujuan!
  const nearestOrigin = useMemo(() => {
    if (!lastFix || destinations.length === 0) return null;
    const destIdSet = new Set(destinations.map((d) => d.stationId));
    const nearest = nearestStation(lastFix, (st) => !destIdSet.has(st.id));
    return nearest?.station ?? null;
  }, [lastFix, destinations]);

  const effectiveOriginId = originId ?? nearestOrigin?.id ?? null;
  const originStation = findStation(effectiveOriginId);
  const originDist = useMemo(() => {
    if (!lastFix || !originStation) return null;
    return haversineDistance(lastFix, originStation);
  }, [lastFix, originStation]);

  // Cek apakah konfigurasi rute ini (asal & tujuan) sudah tersimpan di alarm favorit
  const isCurrentRouteSaved = useMemo(() => {
    if (destinations.length === 0) return false;
    const destIds = destinations.map((d) => d.stationId);
    return savedCommutes.some((c) => {
      const matchOrigin = !c.originId || c.originId === effectiveOriginId;
      const cDestIds = c.destinations?.map((d) => d.stationId) ?? [c.destinationId];
      const matchDests =
        cDestIds.length === destIds.length &&
        cDestIds.every((id, idx) => id === destIds[idx]);
      return matchOrigin && matchDests;
    });
  }, [destinations, savedCommutes, effectiveOriginId]);

  // Moda aktif perjalanan: ditentukan oleh titik awal atau stasiun tujuan pertama
  const activeMode: TransitMode | null = useMemo(() => {
    if (originId) {
      const o = findStation(originId);
      if (o) return o.mode;
    }
    if (destinations.length > 0) {
      const first = findStation(destinations[0].stationId);
      if (first) return first.mode;
    }
    return null;
  }, [originId, destinations]);

  // Deteksi apakah rute yang dipilih melibatkan stasiun MRT bawah tanah
  const mrtUndergroundNames = useMemo(() => {
    const ids: (string | null | undefined)[] = [
      originId,
      ...destinations.map((d) => d.stationId),
    ];
    return getMrtUndergroundNames(ids);
  }, [originId, destinations]);

  // Tambah tujuan baru ke dalam rute
  const handleSelectStation = useCallback(
    (station: Station) => {
      if (pickingFor === 'origin') {
        // Validasi: titik berangkat tidak boleh sama dengan stasiun tujuan yang sudah ada
        if (destinations.some((d) => d.stationId === station.id)) {
          Alert.alert(
            'Lokasi Sama',
            `${station.name} telah dipilih sebagai stasiun tujuan. Silakan pilih stasiun titik awal yang berbeda.`,
          );
          return;
        }

        if (destinations.length > 0) {
          const destStation = findStation(destinations[0].stationId);
          if (destStation && destStation.mode !== station.mode) {
            Alert.alert(
              'Mode Harus Sesuai',
              `Tujuan Anda saat ini bermode ${destStation.mode}. Titik awal juga harus ${stopTerm(destStation.mode, false)} ${destStation.mode}.`,
            );
            return;
          }
        }
        setOriginId(station.id);
        showSnackbar(`Titik berangkat diubah ke ${station.name}.`, 'success');
        setPickerOpen(false);
        return;
      }

      // Memilih tujuan: wajib sesuai dengan activeMode jika sudah ditentukan
      if (activeMode && station.mode !== activeMode) {
        Alert.alert(
          'Mode Harus Sesuai',
          `Titik awal perjalanan Anda bermode ${activeMode}. ${stopTerm(activeMode)} tujuan akhir juga harus sesama ${activeMode}.`,
        );
        return;
      }

      // Validasi agar lokasi tujuan tidak sama dengan lokasi titik awal / terkini
      if (effectiveOriginId && station.id === effectiveOriginId) {
        Alert.alert(
          'Lokasi Sama',
          `${station.name} telah dipilih sebagai titik awal/berangkat. Silakan pilih stasiun atau halte tujuan yang berbeda.`,
        );
        return;
      }

      // Cek apakah stasiun/halte sudah ada di daftar tujuan
      setDestinations((prev) => {
        const exists = prev.some((d) => d.stationId === station.id);
        if (exists) {
          Alert.alert('Sudah dipilih', `${station.name} sudah ada dalam daftar tujuan Anda.`);
          return prev;
        }

        const newEntry = { stationId: station.id, radius: defaultRadius };
        const updated = [...prev, newEntry];

        // Urutkan tujuan secara otomatis berdasarkan jarak dari titik awal (origin / GPS)
        // Jika stasiun baru lebih dekat dari tujuan 1, otomatis menjadi tujuan 1 dan tujuan sebelumnya menjadi tujuan 2
        const refPoint = originStation ? { lat: originStation.lat, lng: originStation.lng } : lastFix;
        if (refPoint && updated.length > 1) {
          updated.sort((a, b) => {
            const stA = findStation(a.stationId);
            const stB = findStation(b.stationId);
            if (!stA || !stB) return 0;
            const distA = haversineDistance(refPoint, stA);
            const distB = haversineDistance(refPoint, stB);
            return distA - distB;
          });
        }

        return updated;
      });
      showSnackbar(`Tujuan ${station.name} berhasil ditambahkan.`, 'success');
      setPickerOpen(false);
    },
    [pickingFor, destinations, activeMode, defaultRadius, setDestinations, setOriginId, originStation, lastFix, effectiveOriginId, showSnackbar],
  );

  const openStationPicker = useCallback(async (target: 'origin' | 'destination') => {
    const gpsOk = await ensureGpsOrPrompt('select-location');
    if (!gpsOk) return;
    setPickingFor(target);
    setPickerOpen(true);
  }, []);

  const handleQuickSelectStation = useCallback(
    async (station: Station) => {
      const gpsOk = await ensureGpsOrPrompt('select-location');
      if (!gpsOk) return;
      handleSelectStation(station);
    },
    [handleSelectStation],
  );

  const handleSelectStationById = useCallback(
    async (stationId: string) => {
      const gpsOk = await ensureGpsOrPrompt('select-location');
      if (!gpsOk) return;
      const station = findStation(stationId);
      if (!station) return;
      if (activeMode && station.mode !== activeMode) {
        Alert.alert(
          'Mode Harus Sesuai',
          `Titik awal Anda bermode ${activeMode}. ${stopTerm(station.mode)} ${station.name} bermode ${station.mode}, sehingga tidak dapat dipilih untuk rute ini.`,
        );
        return;
      }
      if (effectiveOriginId && station.id === effectiveOriginId) {
        Alert.alert(
          'Lokasi Sama',
          `${station.name} telah dipilih sebagai titik awal/berangkat. Silakan pilih stasiun atau halte tujuan yang berbeda.`,
        );
        return;
      }
      setDestinations((prev) => {
        const exists = prev.some((d) => d.stationId === station.id);
        if (exists) {
          Alert.alert('Sudah dipilih', `${station.name} sudah ada dalam daftar tujuan Anda.`);
          return prev;
        }

        const newEntry = { stationId: station.id, radius: defaultRadius };
        const updated = [...prev, newEntry];

        const refPoint = originStation ? { lat: originStation.lat, lng: originStation.lng } : lastFix;
        if (refPoint && updated.length > 1) {
          updated.sort((a, b) => {
            const stA = findStation(a.stationId);
            const stB = findStation(b.stationId);
            if (!stA || !stB) return 0;
            const distA = haversineDistance(refPoint, stA);
            const distB = haversineDistance(refPoint, stB);
            return distA - distB;
          });
        }

        return updated;
      });
    },
    [activeMode, defaultRadius, setDestinations, originStation, lastFix, effectiveOriginId],
  );

  const handleResetRoute = () => {
    resetPlanner();
  };

  const handleRemoveDestination = (index: number) => {
    const targetStation = findStation(destinations[index]?.stationId);
    if (targetStation) {
      setDeleteStationTarget(targetStation);
    } else {
      setDestinations((prev) => prev.filter((_, i) => i !== index));
    }
  };

  const handleConfirmRemoveStationById = useCallback((stationId: string) => {
    const station = findStation(stationId);
    if (station) {
      setDeleteStationTarget(station);
    }
  }, []);

  const handleChangeRadius = (index: number, newRadius: RadiusOption) => {
    setDestinations((prev) =>
      prev.map((d, i) => (i === index ? { ...d, radius: newRadius } : d)),
    );
  };

  const handleChangeTriggerMode = (index: number, mode: AlarmTriggerMode) => {
    setDestinations((prev) =>
      prev.map((d, i) => (i === index ? { ...d, triggerMode: mode, stationOffset: d.stationOffset ?? 1 } : d)),
    );
  };

  const handleChangeStationOffset = (index: number, offset: StationOffsetOption) => {
    setDestinations((prev) =>
      prev.map((d, i) => (i === index ? { ...d, stationOffset: offset } : d)),
    );
  };

  // Hitung koordinat rute untuk ditampilkan di peta
  const destinationIds = useMemo(() => destinations.map((d) => d.stationId), [destinations]);

  const routePolyline = useMemo(() => {
    if (destinationIds.length === 0) return [];
    return getRouteCoordinates(effectiveOriginId, destinationIds, null);
  }, [effectiveOriginId, destinationIds]);

  // Markers untuk Peta (Asal, Tujuan, & Transit)
  const mapMarkers = useMemo(() => {
    const list: MapMarker[] = [];

    // Marker Asal jika dipilih
    if (originStation) {
      list.push({
        lat: originStation.lat,
        lng: originStation.lng,
        title: `Titik Berangkat: ${originStation.name}`,
        subtitle: `${originStation.mode} · ${originStation.line}`,
        isOrigin: true,
      });
    }

    // Cek stasiun transit antara titik berangkat dan tujuan
    let currOriginId = effectiveOriginId;
    const transferStationIds = new Set<string>();

    if (currOriginId && destinations.length > 0) {
      for (const d of destinations) {
        const route = planRoute(currOriginId, d.stationId);
        if (route && route.transfers.length > 0) {
          route.transfers.forEach((t) => {
            transferStationIds.add(t.fromStationId);
            if (t.toStationId !== t.fromStationId) {
              transferStationIds.add(t.toStationId);
            }
          });
        }
        currOriginId = d.stationId;
      }
    }

    // Tambahkan Marker Stasiun Transit jika ada
    transferStationIds.forEach((tId) => {
      // Jangan tandai jika transit sama dengan stasiun asal atau tujuan akhir
      if (tId === effectiveOriginId || destinations.some((d) => d.stationId === tId)) return;
      const s = findStation(tId);
      if (s) {
        list.push({
          lat: s.lat,
          lng: s.lng,
          title: `Stasiun Transit: ${s.name}`,
          subtitle: `Ganti rangkaian / koridor di sini`,
          mode: s.mode,
          isTransfer: true,
        });
      }
    });

    // Marker Tujuan (1, 2, ...)
    destinations.forEach((d, i) => {
      const s = findStation(d.stationId);
      if (s) {
        const trigMode = d.triggerMode ?? 'distance';
        const offset = d.stationOffset ?? 1;
        const triggerSummary = formatTriggerSummary(d.stationId, trigMode, d.radius, offset, undefined, effectiveOriginId);

        list.push({
          lat: s.lat,
          lng: s.lng,
          title: `Tujuan ${i + 1}: ${s.name}`,
          subtitle: `${s.mode} · Alarm ${triggerSummary}`,
          mode: s.mode,
          stopNumber: i + 1,
          radius: d.radius,
          stationId: d.stationId,
        });

        // Jika menggunakan alarm berbasis stasiun, tambahkan marker stasiun pemicu di peta
        if (trigMode === 'station') {
          const offsetSt = getOffsetStation(d.stationId, undefined, offset, effectiveOriginId);
          if (offsetSt && offsetSt.id !== s.id) {
            list.push({
              lat: offsetSt.lat,
              lng: offsetSt.lng,
              title: `Alarm Bunyi di: ${offsetSt.name}`,
              subtitle: `${offset} stasiun sblm ${s.name}`,
              mode: offsetSt.mode,
              isTransfer: true,
            });
          }
        }
      }
    });

    return list;
  }, [originStation, effectiveOriginId, destinations]);

  // Warna rute di peta mengikuti moda tujuan pertama
  const routeColor = useMemo(() => {
    if (destinations.length > 0) {
      const first = findStation(destinations[0].stationId);
      if (first) return modeColors[first.mode];
    }
    return colors.ink;
  }, [destinations]);

  // Validasi sebelum tampilkan konfirmasi mulai perjalanan
  const handlePressStartTrip = () => {
    if (destinations.length === 0) {
      Alert.alert('Pilih Tujuan', 'Silakan tambahkan minimal 1 tujuan (stasiun/halte) terlebih dahulu.');
      return;
    }

    if (effectiveOriginId && destinations[0].stationId === effectiveOriginId) {
      Alert.alert(
        'Titik Awal & Tujuan Sama',
        'Stasiun/halte keberangkatan dan tujuan tidak boleh sama. Silakan pilih stasiun tujuan yang berbeda.',
      );
      return;
    }

    setConfirmStartTripVisible(true);
  };

  // Eksekusi mulai perjalanan setelah konfirmasi
  const handleConfirmStartTrip = () => {
    setConfirmStartTripVisible(false);

    const tripConfig: TripConfig = {
      originId: effectiveOriginId,
      destinationId: destinations[0].stationId,
      destinations,
      radius: destinations[0].radius,
      triggerMode: destinations[0].triggerMode ?? 'distance',
      stationOffset: destinations[0].stationOffset ?? 1,
      soundMode,
      soundId: selectedSoundId,
      customSoundUri: selectedSoundMeta.uri,
      autoTransit,
    };

    requestTrip(tripConfig);

    // Reset rute perencana di Beranda setelah perjalanan dimulai
    resetPlanner();
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={[styles.root, { paddingTop: insets.top, paddingBottom: insets.bottom }]}
    >
      {/* ── Top Bar Minimalis ─────────────────────────────────── */}
      <View style={styles.header}>
        <View style={styles.brandRow}>
          <Image
            source={require('../../assets/logo.png')}
            style={styles.brandLogo}
            resizeMode="contain"
            accessibilityLabel="Logo Kawalin"
          />
          <Text style={styles.brand} accessibilityRole="header">
            Kawalin
          </Text>
          <View style={styles.pillBadge}>
            <Text style={styles.pillText}>Jabodetabek</Text>
          </View>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
        nestedScrollEnabled
        scrollEnabled={!isMapInteracting}
      >
        {/* ── Peta Rute Interaktif (Muncul Otomatis) ──────────── */}
        <View style={styles.mapWrap}>
          <TransitMap
            markers={mapMarkers}
            routePolyline={routePolyline}
            routeColor={routeColor}
            allowedMode={activeMode}
            showNetworkLines={true}
            height={destinations.length > 0 ? 250 : 210}
            onSelectStation={handleSelectStationById}
            onRemoveStation={handleConfirmRemoveStationById}
            onTouchInteractionChange={setIsMapInteracting}
          />
          {destinations.length > 0 && (
            <View style={styles.mapOverlayHint}>
              <Feather name="map" size={12} color={colors.ink} />
              <Text style={styles.mapHintText}>
                {destinations.length} tujuan · Lingkaran menunjukkan radius alarm
              </Text>
            </View>
          )}
        </View>

        {/* ── Sahabat Perjalanan Kawa ─────────────────────────── */}
        <View style={styles.kawaCard}>
          <KawaMascot
            expression={
              destinations.length > 0
                ? 'happy'
                : gpsStatus === 'weak'
                  ? 'confused'
                  : 'idle'
            }
            size={76}
            showSpeechBubble
            customText={
              destinations.length > 0
                ? 'Mantap! Rute sudah siap, ketuk Mulai Perjalanan!'
                : gpsStatus === 'weak'
                  ? 'Sinyal GPS agak lemah nih, pastikan di area terbuka ya!'
                  : 'Tujuanmu yang mana, nih? Pilih stasiun atau halte di bawah ya!'
            }
          />
        </View>

        {/* ── Kartu Perencanaan Rute (Multi-Stop Planner) ───────── */}
        <View style={styles.plannerCard}>
          <View style={styles.plannerHeadRow}>
            <Text style={type.label}>Perencana Rute Perjalanan</Text>
            {activeMode && (
              <Pressable onPress={handleResetRoute} hitSlop={8} style={styles.resetModeBtn}>
                <Feather name="refresh-ccw" size={12} color={colors.inkSecondary} />
                <Text style={styles.resetModeText}>Ganti Mode</Text>
              </Pressable>
            )}
          </View>

          {activeMode && (
            <View style={styles.modeLockBanner}>
              <View style={[styles.modeLockDot, { backgroundColor: modeColors[activeMode] }]} />
              <Text style={styles.modeLockTitle}>
                Mode Terkunci: <Text style={{ fontWeight: '800' }}>{activeMode}</Text> (Titik awal & tujuan wajib sesama {activeMode})
              </Text>
            </View>
          )}

          {/* Titik Berangkat */}
          <View style={styles.stopRow}>
            <View
              style={[
                styles.stopIconCircleOrigin,
                originStation && { backgroundColor: modeColors[originStation.mode] },
              ]}
            >
              <Feather name="navigation" size={13} color="#FFFFFF" />
            </View>
            <View style={styles.stopInfo}>
              <View style={styles.badgeRow}>
                {originStation ? (
                  <ModeBadge mode={originStation.mode} />
                ) : (
                  <View style={styles.gpsPill}>
                    <Text style={styles.gpsPillText}>GPS</Text>
                  </View>
                )}
                <Text style={styles.stopRole}>TITIK BERANGKAT</Text>
              </View>
              <Text style={styles.stopName} numberOfLines={1}>
                {originStation
                  ? `${originStation.mode === 'TJ' ? 'Halte' : 'Stasiun'} ${originStation.name}`
                  : 'Lokasi Anda Saat Ini'}
              </Text>
              <Text style={[type.caption, tabular]}>
                {originStation
                  ? `${originStation.line}${originDist != null ? ` · ±${formatDistance(originDist)} dari Anda` : ''}`
                  : 'Otomatis mengikuti posisi GPS atau pilih stasiun awal'}
              </Text>
            </View>
            <Pressable
              onPress={() => openStationPicker('origin')}
              style={styles.changeBtn}
              accessibilityLabel="Ubah titik berangkat (stasiun/halte)"
            >
              <Feather name="edit-2" size={12} color={colors.ink} />
              <Text style={styles.changeBtnText}>Ubah</Text>
            </Pressable>
          </View>

          {/* Daftar Stasiun & Halte Tujuan */}
          {destinations.length === 0 ? (
            /* Slot Interaktif (Menghindari Duplikasi Tombol) */
            <Pressable
              onPress={() => openStationPicker('destination')}
              style={styles.emptyDestSlot}
              accessibilityRole="button"
              accessibilityLabel="Pilih stasiun atau halte tujuan"
            >
              <View style={styles.emptyDestIconCircle}>
                <Feather name="map-pin" size={15} color={colors.brand} />
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={styles.emptyDestRole}>TITIK TUJUAN</Text>
                <Text style={styles.emptyDestPlaceholder}>
                  Ketuk untuk mencari stasiun / halte...
                </Text>
              </View>
              <Feather name="chevron-right" size={18} color={colors.inkSecondary} />
            </Pressable>
          ) : (
            <>
              {destinations.map((d, index) => {
                const station = findStation(d.stationId);
                if (!station) return null;
                const isLast = index === destinations.length - 1;

                return (
                  <View key={`${d.stationId}-${index}`} style={styles.destItem}>
                    <View style={styles.destTopRow}>
                      <View
                        style={[
                          styles.stopNumberBadge,
                          { backgroundColor: modeColors[station.mode] },
                        ]}
                      >
                        <Text style={styles.stopNumberText}>{index + 1}</Text>
                      </View>
                      <View style={styles.stopInfo}>
                        <View style={styles.badgeRow}>
                          <ModeBadge mode={station.mode} />
                          <Text style={styles.stopRole}>
                            {isLast && destinations.length > 1
                              ? 'TUJUAN AKHIR'
                              : `TUJUAN ${index + 1}`}
                          </Text>
                        </View>
                        <Text style={styles.stopName} numberOfLines={1}>
                          {station.name}
                        </Text>
                        <Text style={type.caption}>{station.line}</Text>
                      </View>
                      <View style={styles.destActionsRight}>
                        {isLast && (
                          <Pressable
                            onPress={() => openStationPicker('destination')}
                            hitSlop={8}
                            style={styles.addStopInlineBtn}
                            accessibilityRole="button"
                            accessibilityLabel="Tambah tujuan"
                          >
                            <Text style={styles.addStopInlineText}>
                              + Tambah Tujuan
                            </Text>
                          </Pressable>
                        )}
                        <Pressable
                          onPress={() => handleRemoveDestination(index)}
                          hitSlop={10}
                          style={styles.removeBtn}
                          accessibilityLabel={`Hapus tujuan ${station.name}`}
                        >
                          <Feather name="x" size={18} color={colors.inkSecondary} />
                        </Pressable>
                      </View>
                    </View>

                    {/* Pemilih Tipe Alarm (Berdasarkan Radius Jarak atau Stasiun Sebelumnya) */}
                    <View style={styles.alarmConfigWrap}>
                      <View style={styles.alarmTypeRow}>
                        <Text style={styles.radiusLabel}>Mode Pengingat:</Text>
                        <View style={styles.alarmTypeSegment}>
                          <SegmentedControl
                            options={TRIGGER_MODE_OPTIONS}
                            value={d.triggerMode ?? 'distance'}
                            onChange={(mode) => handleChangeTriggerMode(index, mode)}
                            accessibilityLabel="Pilih jenis pemicu alarm"
                          />
                        </View>
                      </View>

                      {d.triggerMode === 'station' ? (
                        (() => {
                          const hopDist = getStationHopDistance(effectiveOriginId, d.stationId);
                          // Opsi stasiun yang tersedia dibatasi agar tidak menyamai atau melebihi titik berangkat
                          // Jika hopDist = 3 (mis. Cikarang -> Tambun), opsi yang diizinkan hanya 1 atau 2 stasiun (karena 3 adalah titik berangkat)
                          const availableOptions = STATION_OFFSET_OPTIONS.filter((opt) => opt.value < hopDist);
                          const currentOffset = d.stationOffset ?? 1;
                          const effectiveOffset =
                            availableOptions.length > 0 && !availableOptions.some((o) => o.value === currentOffset)
                              ? availableOptions[availableOptions.length - 1].value
                              : currentOffset;

                          const offsetSt = getOffsetStation(
                            d.stationId,
                            undefined,
                            effectiveOffset,
                            effectiveOriginId,
                          );

                          return (
                            <View style={styles.alarmSubRow}>
                              {availableOptions.length > 0 ? (
                                <>
                                  <View style={styles.stationOffsetRow}>
                                    <Text style={styles.radiusLabel}>Ingatkan:</Text>
                                    <View style={styles.offsetSegmentWrap}>
                                      <SegmentedControl
                                        options={availableOptions}
                                        value={effectiveOffset}
                                        onChange={(offset) => handleChangeStationOffset(index, offset)}
                                        accessibilityLabel="Pilih berapa stasiun sebelum tujuan"
                                      />
                                    </View>
                                  </View>
                                  {offsetSt ? (
                                    <View style={styles.offsetHintBox}>
                                      <Feather name="bell" size={12} color={colors.brand} />
                                      <Text style={styles.offsetHintText}>
                                        Alarm berbunyi saat tiba di{' '}
                                        <Text style={{ fontWeight: '800', color: colors.ink }}>
                                          {offsetSt.mode === 'TJ' ? 'Halte' : 'Stasiun'} {offsetSt.name}
                                        </Text>{' '}
                                        ({effectiveOffset} stasiun sblm {station.name})
                                      </Text>
                                    </View>
                                  ) : null}
                                </>
                              ) : (
                                <View style={styles.offsetWarningBox}>
                                  <Feather name="info" size={13} color="#B45309" />
                                  <Text style={styles.offsetWarningText}>
                                    Jarak ke {station.name} hanya 1 stasiun dari titik berangkat. Gunakan mode <Text style={{ fontWeight: '800' }}>Radius</Text> untuk jarak sangat dekat.
                                  </Text>
                                </View>
                              )}
                            </View>
                          );
                        })()
                      ) : (
                        <View style={styles.radiusRow}>
                          <Text style={styles.radiusLabel}>Radius Jarak:</Text>
                          <View style={styles.radiusSegmentWrap}>
                            <SegmentedControl
                              options={RADIUS_OPTIONS}
                              value={d.radius}
                              onChange={(r) => handleChangeRadius(index, r)}
                              accessibilityLabel="Pilih radius alarm"
                            />
                          </View>
                        </View>
                      )}
                    </View>
                  </View>
                );
              })}

              {/* Baris Tombol Simpan Alarm */}
              <View style={styles.plannerActionsRow}>
                <Pressable
                  onPress={() => {
                    if (!isCurrentRouteSaved) {
                      setSaveModalOpen(true);
                    }
                  }}
                  disabled={isCurrentRouteSaved}
                  style={[
                    styles.savePresetInlineBtn,
                    isCurrentRouteSaved && styles.savePresetInlineBtnSaved,
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel={
                    isCurrentRouteSaved
                      ? 'Rute ini telah tersimpan di daftar alarm'
                      : 'Simpan rute ini sebagai alarm favorit'
                  }
                >
                  <Feather
                    name={isCurrentRouteSaved ? 'check' : 'bookmark'}
                    size={14}
                    color={isCurrentRouteSaved ? colors.inkSecondary : colors.brand}
                  />
                  <Text
                    style={[
                      styles.savePresetInlineText,
                      isCurrentRouteSaved && styles.savePresetInlineTextSaved,
                    ]}
                  >
                    {isCurrentRouteSaved ? 'Tersimpan' : 'Simpan Alarm'}
                  </Text>
                </Pressable>
              </View>
            </>
          )}
        </View>

        {/* ── Info Khusus Jalur MRT Bawah Tanah ───────── */}
        {mrtUndergroundNames.length > 0 && (
          <MrtUndergroundNotice stationNames={mrtUndergroundNames} />
        )}

        {/* ── Saran Cepat (Jika belum ada tujuan) ─────── */}
        {destinations.length === 0 && (
          <View style={styles.quickSection}>
            <Text style={type.label}>Stasiun & Halte Populer</Text>
            <View style={styles.quickGrid}>
              {POPULAR_STATION_IDS.filter((id) => {
                const s = findStation(id);
                return !activeMode || s?.mode === activeMode;
              }).map((id) => {
                const s = findStation(id);
                if (!s) return null;
                const d = lastFix ? haversineDistance(lastFix, s) : null;
                return (
                  <Pressable
                    key={s.id}
                    onPress={() => handleQuickSelectStation(s)}
                    style={styles.quickCard}
                  >
                    <ModeBadge mode={s.mode} />
                    <Text style={styles.quickName} numberOfLines={1}>
                      {s.name}
                    </Text>
                    {d != null && (
                      <Text style={[type.caption, tabular]}>{formatDistance(d)}</Text>
                    )}
                  </Pressable>
                );
              })}
            </View>
          </View>
        )}

        {/* ── Pengaturan Suara (Jika rute sedang dibuat) ───────── */}
        {destinations.length > 0 && (
          <View style={styles.settingsCard}>
            <View style={styles.settingHead}>
              <Text style={type.label}>Cara Membangunkan</Text>
              {soundMode !== 'vibrate' && (
                <Pressable
                  onPress={() => previewAlarm('sound', selectedSoundId, selectedSoundMeta.uri)}
                  hitSlop={10}
                  style={styles.inline}
                  accessibilityLabel="Tes nada alarm"
                >
                  <Feather name="play" size={13} color={colors.brand} />
                  <Text style={styles.testLink}>Tes Alarm</Text>
                </Pressable>
              )}
            </View>
            <SegmentedControl
              options={SOUND_OPTIONS}
              value={soundMode === 'vibrate' ? 'vibrate' : 'sound'}
              onChange={setSoundMode}
              accessibilityLabel="Pilih mode suara"
            />
            <Text style={type.caption}>
              {SOUND_MODE_LABELS[soundMode]?.hint ?? SOUND_MODE_LABELS['sound'].hint}
            </Text>

            {/* Kotak Pemilih Nada & Suara Kustom */}
            {soundMode !== 'vibrate' && (
              <View style={styles.soundSelectorBox}>
                <View style={styles.soundInfoRow}>
                  <View style={styles.soundIconBadge}>
                    <Feather name="music" size={14} color={colors.brand} />
                  </View>
                  <View style={{ flex: 1, gap: 1 }}>
                    <Text style={styles.soundSubLabel}>NADA ALARM AKTIF</Text>
                    <Text style={styles.soundCurrentName} numberOfLines={1}>
                      {selectedSoundMeta.name} {selectedSoundMeta.isCustom ? '· Kustom' : ''}
                    </Text>
                  </View>
                  <Pressable
                    onPress={() => setSoundPickerOpen(true)}
                    style={styles.changeSoundBtn}
                    accessibilityRole="button"
                    accessibilityLabel="Pilih atau tambah suara alarm"
                  >
                    <Feather name="disc" size={13} color={colors.brand} />
                    <Text style={styles.changeSoundText}>Pilih Suara</Text>
                  </Pressable>
                </View>
              </View>
            )}

            <View style={styles.toggleRow}>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={type.heading}>Alarm Transit Otomatis</Text>
                <Text style={type.caption}>
                  Bangunkan juga di titik transit saat berpindah mode/koridor.
                </Text>
              </View>
              <ToggleSwitch
                value={autoTransit}
                onValueChange={setAutoTransit}
                accessibilityLabel="Alarm transit otomatis"
              />
            </View>
          </View>
        )}
      </ScrollView>

      {/* ── Bottom Bar: Tombol Setel Alarm (Hanya Muncul Saat Ada Tujuan) ── */}
      {destinations.length > 0 && (
        <View style={styles.bottomBar}>
          <Pressable
            onPress={handlePressStartTrip}
            style={({ pressed }) => [styles.mainCta, pressed && { opacity: 0.88 }]}
            accessibilityRole="button"
          >
            <MaterialCommunityIcons name="alarm" size={20} color={colors.onInk} />
            <Text style={styles.mainCtaText}>
              Setel Alarm ( {destinations.length} )
            </Text>
          </Pressable>
        </View>
      )}

      {/* Sheet Pemilih Stasiun */}
      <StationPickerSheet
        visible={pickerOpen}
        currentDestinationId={destinations[0]?.stationId}
        excludeIds={
          pickingFor === 'destination' && effectiveOriginId
            ? [effectiveOriginId, ...destinations.map((d) => d.stationId)]
            : pickingFor === 'origin'
              ? destinations.map((d) => d.stationId)
              : []
        }
        allowedMode={
          pickingFor === 'origin' && destinations.length > 0
            ? findStation(destinations[0].stationId)?.mode ?? null
            : pickingFor === 'destination'
              ? activeMode
              : null
        }
        title={
          pickingFor === 'origin'
            ? 'Pilih Titik Berangkat'
            : activeMode
              ? `Pilih Tujuan (${activeMode})`
              : 'Pilih Stasiun / Halte Tujuan'
        }
        subtitle={
          pickingFor === 'origin' && destinations.length > 0
            ? `Tujuan Anda adalah ${findStation(destinations[0].stationId)?.mode}. Titik awal juga harus ${findStation(destinations[0].stationId)?.mode}.`
            : activeMode
              ? `Titik awal adalah ${activeMode}. Tujuan harus sesama ${activeMode}.`
              : 'Pilih stasiun atau halte di Jabodetabek'
        }
        onClose={() => setPickerOpen(false)}
        onSelect={handleSelectStation}
      />

      {/* Modal Simpan Alarm */}
      {destinations.length > 0 && (
        <SaveAlarmModal
          visible={saveModalOpen}
          originId={effectiveOriginId}
          destinationId={destinations[0].stationId}
          destinations={destinations}
          radius={destinations[0].radius}
          triggerMode={destinations[0].triggerMode}
          stationOffset={destinations[0].stationOffset}
          soundMode={soundMode}
          soundId={selectedSoundId}
          autoTransit={autoTransit}
          onClose={() => setSaveModalOpen(false)}
          onSaved={(lbl) => {
            showSnackbar(`Alarm "${lbl}" berhasil disimpan.`, 'success');
          }}
        />
      )}

      {/* Sheet Pemilih Nada Suara Alarm & Custom */}
      <AlarmSoundPickerSheet
        visible={soundPickerOpen}
        onClose={() => setSoundPickerOpen(false)}
      />

      {/* Modal Dialog Konfirmasi Hapus Tujuan Kustom */}
      <ConfirmDialog
        visible={!!deleteStationTarget}
        title="Hapus Tujuan?"
        message={`Apakah Anda yakin ingin menghapus ${deleteStationTarget?.name ?? 'stasiun ini'} dari daftar tujuan perjalanan Anda?`}
        confirmText="Hapus"
        cancelText="Batal"
        isDestructive
        icon="trash-2"
        onConfirm={() => {
          if (deleteStationTarget) {
            setDestinations((prev) => prev.filter((d) => d.stationId !== deleteStationTarget.id));
            showSnackbar(`Tujuan ${deleteStationTarget.name} berhasil dihapus.`, 'success');
          }
          setDeleteStationTarget(null);
        }}
        onCancel={() => setDeleteStationTarget(null)}
      />

      {/* Modal Dialog Konfirmasi Mulai Perjalanan */}
      <ConfirmDialog
        visible={confirmStartTripVisible}
        title="Mulai Perjalanan?"
        message={`Alarm geofencing akan aktif untuk ${destinations.length} tujuan perjalanan Anda menuju ${findStation(destinations[0]?.stationId)?.name ?? 'tujuan'}.`}
        confirmText="Mulai Alarm"
        cancelText="Periksa Lagi"
        isDestructive={false}
        icon="bell"
        onConfirm={handleConfirmStartTrip}
        onCancel={() => setConfirmStartTripVisible(false)}
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.paper },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: space.md,
    paddingTop: space.sm,
    paddingBottom: space.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  brandLogo: { width: 24, height: 24, borderRadius: 5 },
  brand: { fontSize: 18, fontWeight: '900', letterSpacing: -0.5, color: colors.brand },
  pillBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    backgroundColor: colors.brandTint,
    borderWidth: 1,
    borderColor: colors.brandTintBorder,
  },
  pillText: { fontSize: 10, fontWeight: '800', letterSpacing: 0.3, color: colors.brand },
  scroll: { paddingBottom: 100 },
  kawaCard: {
    marginHorizontal: space.md,
    marginTop: space.sm,
    paddingVertical: space.sm,
    paddingHorizontal: space.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    alignItems: 'center',
  },
  mapWrap: { position: 'relative' },
  mapOverlayHint: {
    position: 'absolute',
    bottom: 8,
    left: space.md,
    right: space.md,
    backgroundColor: 'rgba(255,255,255,0.95)',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  mapHintText: { fontSize: 11, fontWeight: '700', color: colors.ink },
  plannerCard: {
    margin: space.md,
    padding: space.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    gap: space.md,
  },
  plannerHeadRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  resetModeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
    backgroundColor: '#EAEAE7',
  },
  resetModeText: { fontSize: 11, fontWeight: '700', color: colors.inkSecondary },
  modeLockBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 4,
    backgroundColor: colors.paper,
    borderWidth: 1,
    borderColor: colors.border,
  },
  modeLockDot: { width: 8, height: 8, borderRadius: 4 },
  modeLockTitle: { fontSize: 11, color: colors.ink, flex: 1 },
  stopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    paddingVertical: space.xs,
  },
  stopIconCircleOrigin: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: colors.brand,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stopInfo: { flex: 1, gap: 2 },
  stopRole: { fontSize: 10, fontWeight: '800', letterSpacing: 0.8, color: colors.inkSecondary },
  stopName: { ...type.heading, fontSize: 16 },
  badgeRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  changeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: 6,
    backgroundColor: colors.surface,
  },
  changeBtnText: { fontSize: 12, fontWeight: '700', color: colors.ink },
  destItem: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: space.sm,
    gap: space.sm,
  },
  destTopRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  stopNumberBadge: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stopNumberText: { fontSize: 13, fontWeight: '900', color: '#FFFFFF' },
  destActionsRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  removeBtn: { padding: 4 },
  alarmConfigWrap: {
    paddingLeft: 34,
    gap: space.xs,
  },
  alarmTypeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.sm,
  },
  alarmTypeSegment: { flex: 1, maxWidth: 200 },
  alarmSubRow: {
    gap: space.xs,
    marginTop: 4,
  },
  stationOffsetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.sm,
  },
  offsetSegmentWrap: { flex: 1, maxWidth: 220 },
  offsetHintBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FEF3F2',
    borderWidth: 1,
    borderColor: '#FECDCA',
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginTop: 2,
  },
  offsetHintText: {
    fontSize: 11,
    color: colors.ink,
    flex: 1,
    lineHeight: 15,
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
    paddingVertical: 6,
    marginTop: 2,
  },
  offsetWarningText: {
    fontSize: 11,
    color: '#92400E',
    flex: 1,
    lineHeight: 15,
  },
  radiusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.sm,
  },
  radiusLabel: { fontSize: 12, fontWeight: '600', color: colors.inkSecondary },
  radiusSegmentWrap: { flex: 1, maxWidth: 200 },
  addStopBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
    height: 48,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.ink,
    borderRadius: 6,
    backgroundColor: colors.paper,
    marginTop: space.xs,
  },
  addStopBtnPressed: { backgroundColor: '#EAEAE7' },
  addStopText: { fontSize: 14, fontWeight: '800', color: colors.ink },
  quickSection: { paddingHorizontal: space.md, gap: space.sm, marginTop: space.xs },
  quickGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  quickCard: {
    width: '48%',
    padding: space.sm,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 6,
    gap: 4,
  },
  quickName: { fontSize: 14, fontWeight: '700', color: colors.ink },
  settingsCard: {
    marginHorizontal: space.md,
    padding: space.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    gap: space.md,
  },
  settingHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  testLink: { fontSize: 12, fontWeight: '700', color: colors.brand },
  inline: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: space.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    gap: space.md,
  },
  commutesSection: { gap: space.sm },
  sectionHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    paddingHorizontal: space.lg,
  },
  commuteRow: { gap: space.sm, paddingHorizontal: space.lg, justifyContent: 'center' },
  sectionHeadLeft: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  emptyCommutesCard: {
    marginHorizontal: space.lg,
    padding: space.md,
    backgroundColor: colors.surface,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
  },
  emptyCommutesText: { fontSize: 12, color: colors.inkSecondary, lineHeight: 17 },
  emptyDestSlot: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    padding: space.md,
    backgroundColor: colors.paper,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderStyle: 'dashed',
    marginTop: 4,
  },
  emptyDestIconCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.brandTint,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.brandTintBorder,
  },
  emptyDestRole: { fontSize: 10, fontWeight: '800', letterSpacing: 0.8, color: colors.inkSecondary },
  emptyDestPlaceholder: { fontSize: 13, fontWeight: '700', color: colors.ink },
  plannerActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 6,
  },
  addStopInlineBtn: {
    paddingVertical: 2,
    paddingHorizontal: 4,
  },
  addStopInlineText: { fontSize: 12, fontWeight: '800', color: colors.brand },
  savePresetInlineBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 11,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: colors.brandTintBorder,
    backgroundColor: colors.brandTint,
  },
  savePresetInlineBtnSaved: {
    backgroundColor: '#EAEAE7',
    borderColor: colors.border,
    opacity: 0.85,
  },
  savePresetInlineText: { fontSize: 12, fontWeight: '800', color: colors.brand },
  savePresetInlineTextSaved: { color: colors.inkSecondary },
  soundSelectorBox: {
    padding: space.sm,
    backgroundColor: colors.paper,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    marginTop: 2,
  },
  soundInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
  },
  soundIconBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.brandTint,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.brandTintBorder,
  },
  soundSubLabel: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.6,
    color: colors.inkSecondary,
  },
  soundCurrentName: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.ink,
  },
  changeSoundBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: colors.brand,
    backgroundColor: '#FFFFFF',
  },
  changeSoundText: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.brand,
  },
  gpsPill: { paddingHorizontal: 6, paddingVertical: 1, backgroundColor: '#EAEAE7', borderRadius: 3 },
  gpsPillText: { fontSize: 9, fontWeight: '900', color: colors.inkSecondary },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: space.md,
    paddingVertical: space.md,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  mainCta: {
    height: 56,
    borderRadius: 8,
    backgroundColor: colors.brand,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
  },
  mainCtaText: { color: colors.onInk, fontSize: 17, fontWeight: '800', letterSpacing: -0.2 },
});
