import * as Location from 'expo-location';
import * as Notifications from 'expo-notifications';
import { Alert, Linking, Platform } from 'react-native';
import { useCommuteStore } from '../store/useCommuteStore';
import type { TripConfig } from '../types/transit';
import { buildAlarmStages, planRoute } from '../utils/transitRouter';
import { stopAlarm } from './alarmService';
import { startTracking, stopTracking } from './locationTask';

const newId = () => `trip-${Date.now().toString(36)}`;

/**
 * Pintu masuk semua aktivasi alarm (Setup Sheet maupun 1-Tap Rute Harian).
 * Jika izin lokasi belum lengkap, tampilkan Prominent Disclosure dulu — bukan pop-up OS langsung.
 */
export async function requestTrip(config: TripConfig): Promise<void> {
  const store = useCommuteStore.getState();

  // Validasi stasiun awal dan tujuan tidak boleh sama persis
  if (config.originId && config.destinationId && config.originId === config.destinationId) {
    Alert.alert(
      'Titik Awal & Tujuan Sama',
      'Stasiun/halte keberangkatan dan tujuan tidak boleh sama. Silakan pilih stasiun tujuan yang berbeda.',
    );
    return;
  }

  // Pada platform web, langsung mulai perjalanan tanpa memicu modal background Android
  if (Platform.OS === 'web') {
    await startTrip(config);
    return;
  }

  const [fg, bg] = await Promise.all([
    Location.getForegroundPermissionsAsync().catch(() => ({ granted: false })),
    Location.getBackgroundPermissionsAsync().catch(() => ({ granted: false })),
  ]);
  if (fg.granted && (bg.granted || store.disclosureAccepted)) {
    await startTrip(config);
    return;
  }
  store.setPendingConfig(config);
}

/** Dipanggil dari layar Prominent Disclosure setelah pengguna menekan "Lanjutkan". */
export async function acceptDisclosureAndStart(): Promise<void> {
  const store = useCommuteStore.getState();
  store.acceptDisclosure();
  const config = store.pendingConfig;

  const fg = await Location.requestForegroundPermissionsAsync().catch(() => ({ granted: false }));
  if (!fg.granted) {
    store.setPendingConfig(null);
    Alert.alert(
      'Izin lokasi diperlukan',
      'Tanpa lokasi, Kawalin tidak bisa tahu kapan Anda mendekati tujuan.',
      [
        { text: 'Tutup', style: 'cancel' },
        { text: 'Buka Pengaturan', onPress: () => Linking.openSettings() },
      ],
    );
    return;
  }

  const bg = await Location.requestBackgroundPermissionsAsync().catch(() => ({ granted: false }));
  await Notifications.requestPermissionsAsync().catch(() => undefined);
  store.setPendingConfig(null);

  if (!bg.granted && Platform.OS !== 'web') {
    Alert.alert(
      'Alarm hanya saat layar menyala',
      'Pilih "Izinkan sepanjang waktu" agar alarm tetap berbunyi saat layar terkunci. Anda bisa mengubahnya di Pengaturan.',
      [
        { text: 'Mengerti', style: 'cancel' },
        { text: 'Buka Pengaturan', onPress: () => Linking.openSettings() },
      ],
    );
  }
  if (config) await startTrip(config);
}

export function declineDisclosure(): void {
  useCommuteStore.getState().setPendingConfig(null);
}

export async function startTrip(config: TripConfig): Promise<void> {
  const store = useCommuteStore.getState();
  const route = config.originId ? planRoute(config.originId, config.destinationId) : null;
  const stages = buildAlarmStages(config, route);

  stopAlarm();
  await stopTracking().catch(() => undefined);
  store.beginTrip({
    id: newId(),
    config,
    stages,
    stageIndex: 0,
    startedAt: Date.now(),
    stageStartDistance: null,
    lastDistance: null,
    pollIntervalMs: 30_000,
  });

  try {
    await startTracking();
  } catch (e) {
    console.warn('Pelacakan lokasi awal:', e);
    store.setTrackingMode('foreground');
    store.setGpsStatus('searching');
  }
}

export async function cancelTrip(): Promise<void> {
  stopAlarm();
  await stopTracking();
  useCommuteStore.getState().endTrip();
  Notifications.dismissAllNotificationsAsync().catch(() => undefined);
}

/** Matikan alarm yang berbunyi. Alarm transit → lanjut ke tahap berikutnya; final → selesai. */
export async function dismissAlarm(): Promise<void> {
  stopAlarm();
  Notifications.dismissAllNotificationsAsync().catch(() => undefined);
  const result = useCommuteStore.getState().dismissRing();
  if (result === 'finished') {
    await stopTracking();
    return;
  }
  // Mulai ulang agar notifikasi persisten menampilkan target tahap berikutnya.
  await startTracking().catch(() => undefined);
}
