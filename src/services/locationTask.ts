import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import { Platform } from 'react-native';
import { findStation, getMrtTravelTimeSeconds, getStation, LINES, stopTerm } from '../data/stations';
import { ensureStoreHydrated, useCommuteStore } from '../store/useCommuteStore';
import type { GpsStatus, LocationFix, TrackingStateUI } from '../types/transit';
import { formatRadius, haversineDistance } from '../utils/haversine';
import { notifyArrival, startAlarm } from './alarmService';

export const LOCATION_TASK = 'kawalin-geofence-task';

/**
 * Filter akurasi GPS: abaikan titik koordinat jika accuracy > 100m
 * agar terhindar dari lompatan lokasi palsu / GPS drift.
 */
export const MAX_RELIABLE_ACCURACY_M = 100;

/** Buffer waktu aman sebelum stasiun tujuan tiba (90 detik) */
export const TUNNEL_BUFFER_SECONDS = 90;

/**
 * Jika sinyal GPS hilang total (OS tidak mengirim callback lokasi) selama 20 detik
 * pada segmen MRT bawah tanah, otomatis aktifkan mode estimasi terowongan.
 */
export const TUNNEL_SIGNAL_LOSS_MS = 20_000;

/**
 * 1. Adaptive Location Polling (KRL, LRT, TJ):
 *   - Jarak > 3 km : interval 15 - 20 detik (17.500 ms) dengan Balanced Accuracy.
 *   - Jarak <= 3 km: interval 3 - 5 detik (4.000 ms) dengan High Accuracy GPS.
 */
export function pollIntervalFor(distanceM: number | null): number {
  if (distanceM == null) return 17_500;
  if (distanceM > 3_000) return 17_500; // 15-20 detik
  return 4_000; // 3-5 detik
}

function gpsStatusFor(accuracy: number | null): GpsStatus {
  if (accuracy == null) return 'ok';
  return accuracy <= MAX_RELIABLE_ACCURACY_M ? 'ok' : 'weak';
}

export function toFix(loc: Location.LocationObject): LocationFix {
  return {
    lat: loc.coords.latitude,
    lng: loc.coords.longitude,
    accuracy: loc.coords.accuracy ?? null,
    timestamp: loc.timestamp,
  };
}

function buildTaskOptions(intervalMs: number): Location.LocationTaskOptions {
  const { activeTrip } = useCommuteStore.getState();
  const stage = activeTrip?.stages[activeTrip.stageIndex];
  const station = stage ? getStation(stage.stationId) : null;
  const stageText =
    activeTrip && activeTrip.stages.length > 1
      ? ` · tahap ${activeTrip.stageIndex + 1}/${activeTrip.stages.length}`
      : '';

  const isHighAccuracy = intervalMs <= 5_000;

  return {
    accuracy: isHighAccuracy ? Location.Accuracy.High : Location.Accuracy.Balanced,
    timeInterval: intervalMs,
    distanceInterval: 0,
    deferredUpdatesInterval: intervalMs,
    activityType: Location.ActivityType.OtherNavigation,
    pausesUpdatesAutomatically: false,
    showsBackgroundLocationIndicator: true,
    // Persistent notification (Android foreground service) agar proses tidak dimatikan OS.
    foregroundService: {
      notificationTitle: station ? `Menuju ${station.name}` : 'Kawalin · Pelacakan Aktif',
      notificationBody: stage
        ? stage.triggerMode === 'station' && stage.triggerStationId
          ? `Alarm bunyi ${stage.stationOffset ?? 1} stasiun sebelum ${station?.name ?? 'tujuan'}${findStation(stage.triggerStationId) ? ` (di ${findStation(stage.triggerStationId)?.name})` : ''}`
          : `Alarm bunyi dalam radius ${formatRadius(stage.radius)}${stageText}`
        : 'Memantau jarak ke tujuan',
      notificationColor: '#141413',
      killServiceOnDestroy: false,
    },
  };
}

// ── Mode foreground (fallback bila izin latar belakang ditolak / web) ───────
let watchSub: Location.LocationSubscription | null = null;
let activeIntervalMs: number | null = null;

// Tunnel Fallback Interval Timer (saat GPS hilang di bawah tanah)
let tunnelTimer: ReturnType<typeof setInterval> | null = null;
// Watchdog bila OS berhenti mengirim callback GPS sama sekali di terowongan
let tunnelWatchdogTimer: ReturnType<typeof setTimeout> | null = null;

async function startForegroundWatch(intervalMs: number) {
  watchSub?.remove();
  const isHighAccuracy = intervalMs <= 5_000;
  watchSub = await Location.watchPositionAsync(
    {
      accuracy: isHighAccuracy ? Location.Accuracy.High : Location.Accuracy.Balanced,
      timeInterval: intervalMs,
      distanceInterval: 0,
    },
    (loc) => {
      processLocation(toFix(loc)).catch(() => undefined);
    },
  );
}

async function applyInterval(intervalMs: number) {
  const mode = useCommuteStore.getState().trackingMode;
  activeIntervalMs = intervalMs;
  if (mode === 'background') {
    await Location.startLocationUpdatesAsync(LOCATION_TASK, buildTaskOptions(intervalMs));
  } else if (mode === 'foreground') {
    await startForegroundWatch(intervalMs);
  }
}

/**
 * Memicu alarm kedatangan (baik via GPS Geofence maupun Tunnel ETA)
 */
async function triggerArrivalAlarm(): Promise<void> {
  const store = useCommuteStore.getState();
  const trip = store.activeTrip;
  if (!trip || store.ringingStage != null) return;

  stopTunnelCountdown();
  clearTunnelWatchdog();
  const stage = trip.stages[trip.stageIndex];
  const target = getStation(stage.stationId);

  store.ring(trip.stageIndex);
  await startAlarm(trip.config.soundMode, trip.config.soundId, trip.config.customSoundUri);

  const stopLabel = stopTerm(target.mode);
  const lead =
    trip.trackingStatusUI === 'TUNNEL_ESTIMATION'
      ? 'Sebentar lagi'
      : stage.triggerMode === 'station'
        ? `${stage.stationOffset ?? 1} ${stopLabel.toLowerCase()} lagi`
        : `${formatRadius(stage.radius)} lagi`;
  const kindLabel = stage.kind === 'transit' ? `${stopLabel} Transit` : `${stopLabel} Tujuan`;
  const title = `Bangun! ${lead} sampai ${kindLabel} ${target.name}`;
  const body =
    stage.kind === 'final'
      ? 'Siap-siap turun. Geser untuk mematikan alarm.'
      : stage.nextHint ?? 'Siap-siap turun untuk transit.';
  await notifyArrival(title, body);
}

/**
 * 2. Mode Hybrid Khusus MRT Jakarta (Underground Fallback Countdown)
 */
function startTunnelCountdown(totalEtaSeconds: number) {
  if (tunnelTimer) return; // sudah berjalan
  let remaining = totalEtaSeconds;

  tunnelTimer = setInterval(async () => {
    remaining -= 1;
    const store = useCommuteStore.getState();
    const trip = store.activeTrip;
    if (!trip || store.ringingStage != null) {
      stopTunnelCountdown();
      return;
    }

    store.patchTrip({
      tunnelRemainingSeconds: remaining,
      trackingStatusUI: 'TUNNEL_ESTIMATION',
    });

    // Aturan Trigger: Tunnel Fallback Mode mencapai sisa waktu <= 90 detik sebelum stasiun tujuan
    if (remaining <= TUNNEL_BUFFER_SECONDS) {
      stopTunnelCountdown();
      await triggerArrivalAlarm();
    }
  }, 1000);
}

function stopTunnelCountdown() {
  if (tunnelTimer) {
    clearInterval(tunnelTimer);
    tunnelTimer = null;
  }
  const store = useCommuteStore.getState();
  if (store.activeTrip?.tunnelRemainingSeconds != null) {
    store.patchTrip({ tunnelRemainingSeconds: null });
  }
}

function clearTunnelWatchdog() {
  if (tunnelWatchdogTimer) {
    clearTimeout(tunnelWatchdogTimer);
    tunnelWatchdogTimer = null;
  }
}

/**
 * Cek apakah rute aktif saat ini melibatkan stasiun bawah tanah MRT
 */
function isMrtUndergroundStage(stageStationId: string): boolean {
  const target = findStation(stageStationId);
  return target?.mode === 'MRT' && target?.trackType === 'underground';
}

function engageTunnelEstimation(): boolean {
  const store = useCommuteStore.getState();
  const trip = store.activeTrip;
  if (!trip || store.ringingStage != null) return false;

  const stage = trip.stages[trip.stageIndex];
  if (!stage || stage.mode !== 'MRT' || !isMrtUndergroundStage(stage.stationId)) {
    return false;
  }

  const target = getStation(stage.stationId);
  const lastStationId = trip.lastKnownStationId ?? trip.config.originId ?? 'mrt-asean';
  const lastStation = findStation(lastStationId);

  const isPastTransition =
    lastStation?.trackType === 'underground' ||
    lastStationId === 'mrt-asean' ||
    lastStationId === 'mrt-senayan';

  if (!isPastTransition) return false;

  if (trip.tunnelRemainingSeconds == null) {
    const travelTime = getMrtTravelTimeSeconds(lastStationId, target.id);
    store.patchTrip({
      tunnelRemainingSeconds: travelTime,
      trackingStatusUI: 'TUNNEL_ESTIMATION',
    });
    startTunnelCountdown(travelTime);
  } else {
    store.patchTrip({ trackingStatusUI: 'TUNNEL_ESTIMATION' });
    if (!tunnelTimer) {
      startTunnelCountdown(trip.tunnelRemainingSeconds);
    }
  }
  return true;
}

function armTunnelWatchdog() {
  clearTunnelWatchdog();
  const { activeTrip, ringingStage } = useCommuteStore.getState();
  if (!activeTrip || ringingStage != null) return;
  const stage = activeTrip.stages[activeTrip.stageIndex];
  if (!stage || stage.mode !== 'MRT' || !isMrtUndergroundStage(stage.stationId)) return;

  tunnelWatchdogTimer = setTimeout(() => {
    tunnelWatchdogTimer = null;
    engageTunnelEstimation();
  }, TUNNEL_SIGNAL_LOSS_MS);
}

/**
 * Inti geofence & hybrid tracking:
 * 1. Adaptive Polling (KRL, LRT, TJ).
 * 2. Filter akurasi GPS drift (> 100 meter diabaikan).
 * 3. MRT Tunnel Fallback Mode saat masuk segmen underground & sinyal drop.
 * 4. Trigger Alarm (Jarak <= radius ATAU ETA Tunnel <= 90s).
 */
export async function processLocation(fix: LocationFix): Promise<void> {
  await ensureStoreHydrated();
  const store = useCommuteStore.getState();
  const trip = store.activeTrip;
  if (!trip || store.ringingStage != null) return;

  const stage = trip.stages[trip.stageIndex];
  const target = getStation(stage.stationId);
  const isMrtUnderground = isMrtUndergroundStage(stage.stationId);

  // Filter Akurasi GPS
  const accuracy = fix.accuracy ?? 999;
  const isGpsValid = accuracy <= MAX_RELIABLE_ACCURACY_M;

  // Update status GPS ke store
  store.setGpsStatus(gpsStatusFor(fix.accuracy));

  // --- LOGIKA MRT TUNNEL FALLBACK ---
  if (stage.mode === 'MRT' && isMrtUnderground) {
    // Jika sinyal GPS buruk (> 100m) atau hilang
    if (!isGpsValid) {
      if (engageTunnelEstimation()) {
        return; // Mengandalkan tunnel timer
      }
    } else {
      // GPS kembali valid di dalam stasiun bawah tanah (Wi-Fi/seluler stasiun)
      stopTunnelCountdown();
      armTunnelWatchdog();
      store.setFix(fix);

      // Kalibrasi ulang posisi stasiun saat ini
      const mrtStations = LINES.MRT_NS.stationIds.map((id) => getStation(id));
      let closestStation = mrtStations[0];
      let minStationDist = haversineDistance(fix, closestStation);

      for (const s of mrtStations) {
        const d = haversineDistance(fix, s);
        if (d < minStationDist) {
          minStationDist = d;
          closestStation = s;
        }
      }

      // Jika dalam jangkauan stasiun tertentu (radius peron <= 300m), update lastKnownStationId
      if (minStationDist <= 300) {
        store.patchTrip({ lastKnownStationId: closestStation.id });
      }
    }
  }

  // Jika GPS tidak valid (> 100m), abaikan titik koordinat untuk mencegah drift
  if (!isGpsValid) {
    store.patchTrip({ trackingStatusUI: 'GPS_WEAK' });
    return;
  }

  // GPS Valid: Simpan titik fix & matikan tunnel countdown jika aktif
  stopTunnelCountdown();
  store.setFix(fix);

  // Hitung jarak Haversine offline real-time
  const distance = haversineDistance(fix, target);
  let distanceToMonitor = distance;

  // Jika alarm berbasis stasiun (offset stasiun), hitung jarak ke stasiun pemicu
  if (stage.triggerMode === 'station' && stage.triggerStationId) {
    const triggerStation = findStation(stage.triggerStationId);
    if (triggerStation) {
      const distToTrigger = haversineDistance(fix, triggerStation);
      // Gunakan jarak ke stasiun pemicu untuk penentuan polling interval
      distanceToMonitor = Math.min(distance, distToTrigger);
      // Pemicu Alarm: Pengguna tiba di stasiun pemicu (radius 500m dari peron/halte pemicu)
      if (distToTrigger <= 500) {
        await triggerArrivalAlarm();
        return;
      }
    }
  }

  const interval = pollIntervalFor(distanceToMonitor);

  const statusUI: TrackingStateUI = 'GPS_ACTIVE';

  store.patchTrip({
    lastDistance: distance,
    stageStartDistance: trip.stageStartDistance ?? distance,
    pollIntervalMs: interval,
    trackingStatusUI: statusUI,
  });

  // Pemicu Alarm Standar (Radius Jarak ke stasiun tujuan)
  if (distance <= stage.radius) {
    await triggerArrivalAlarm();
    return;
  }

  // Terapkan adaptive interval bila berubah (misal transisi > 3km ke <= 3km)
  if (interval !== activeIntervalMs) {
    await applyInterval(interval).catch(() => undefined);
  }
}

TaskManager.defineTask<{ locations: Location.LocationObject[] }>(LOCATION_TASK, async ({ data, error }) => {
  if (error || !data?.locations?.length) return;
  const latest = data.locations[data.locations.length - 1];
  await processLocation(toFix(latest));
});

/** Mulai pelacakan untuk tahap aktif. Background bila diizinkan, foreground sebagai fallback. */
export async function startTracking(): Promise<'background' | 'foreground'> {
  let fg = await Location.getForegroundPermissionsAsync().catch(() => ({ granted: false }));
  if (!fg.granted) {
    fg = await Location.requestForegroundPermissionsAsync().catch(() => ({ granted: false }));
  }

  const store = useCommuteStore.getState();
  const interval = pollIntervalFor(store.activeTrip?.lastDistance ?? null);
  activeIntervalMs = interval;

  let mode: 'background' | 'foreground' = 'foreground';
  if (Platform.OS !== 'web') {
    const bg = await Location.getBackgroundPermissionsAsync().catch(() => ({ granted: false }));
    if (bg.granted) {
      watchSub?.remove();
      watchSub = null;
      try {
        await Location.startLocationUpdatesAsync(LOCATION_TASK, buildTaskOptions(interval));
        mode = 'background';
      } catch {
        await startForegroundWatch(interval);
        mode = 'foreground';
      }
    } else {
      await startForegroundWatch(interval);
      mode = 'foreground';
    }
  } else {
    await startForegroundWatch(interval);
    mode = 'foreground';
  }

  store.setTrackingMode(mode);
  store.setGpsStatus('searching');

  // Set default initial tracking status
  store.patchTrip({ trackingStatusUI: 'GPS_ACTIVE' });
  armTunnelWatchdog();

  refreshNow().catch(() => undefined);
  return mode;
}

export async function refreshNow(): Promise<void> {
  try {
    const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
    await processLocation(toFix(loc));
  } catch {
    const store = useCommuteStore.getState();
    if (!store.lastFix && store.activeTrip) {
      const origin = findStation(store.activeTrip.config.originId);
      if (origin) {
        await processLocation({ lat: origin.lat, lng: origin.lng, accuracy: 25, timestamp: Date.now() });
      }
    }
  }
}

export async function stopTracking(): Promise<void> {
  stopTunnelCountdown();
  clearTunnelWatchdog();
  watchSub?.remove();
  watchSub = null;
  activeIntervalMs = null;
  if (Platform.OS !== 'web') {
    try {
      if (await Location.hasStartedLocationUpdatesAsync(LOCATION_TASK)) {
        await Location.stopLocationUpdatesAsync(LOCATION_TASK);
      }
    } catch {
      // ignore
    }
  }
  useCommuteStore.getState().setTrackingMode(null);
}

/** Setelah app dibuka ulang: lanjutkan pelacakan jika masih ada perjalanan aktif. */
export async function resumeTrackingIfNeeded(): Promise<void> {
  await ensureStoreHydrated();
  const { activeTrip, ringingStage } = useCommuteStore.getState();
  if (!activeTrip || ringingStage != null) return;
  if (Platform.OS !== 'web') {
    const running = await Location.hasStartedLocationUpdatesAsync(LOCATION_TASK).catch(() => false);
    if (running) {
      useCommuteStore.getState().setTrackingMode('background');
      activeIntervalMs = activeTrip.pollIntervalMs;
      return;
    }
  }
  await startTracking().catch(() => undefined);
}
