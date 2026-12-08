import * as Location from 'expo-location';
import { Linking, Platform } from 'react-native';
import { useCommuteStore, type GpsPromptReason } from '../store/useCommuteStore';

/**
 * Mengecek apakah layanan Lokasi / GPS pada perangkat sedang menyala.
 * Pada platform Web, selalu mengembalikan true agar simulator tetap bisa dipakai.
 */
export async function isGpsEnabled(): Promise<boolean> {
  if (Platform.OS === 'web') return true;
  try {
    return await Location.hasServicesEnabledAsync();
  } catch {
    return false;
  }
}

/**
 * Membuka dialog cepat aktifkan GPS Android (jika tersedia), atau fallback ke
 * Pengaturan Lokasi perangkat.
 */
export async function openLocationSettings(): Promise<boolean> {
  if (Platform.OS === 'web') return true;

  if (Platform.OS === 'android') {
    try {
      await Location.enableNetworkProviderAsync();
      const enabled = await isGpsEnabled();
      if (enabled) return true;
    } catch {
      // Pengguna membatalkan dialog cepat atau perangkat tidak mendukung — buka Pengaturan Lokasi.
    }
    try {
      await Linking.sendIntent('android.settings.LOCATION_SOURCE_SETTINGS');
      return await isGpsEnabled();
    } catch {
      // Fallback ke pengaturan umum aplikasi.
    }
  }

  await Linking.openSettings().catch(() => undefined);
  return await isGpsEnabled();
}

/**
 * Memastikan GPS aktif sebelum pengguna memilih lokasi awal/tujuan.
 * Jika GPS mati, tampilkan popup wajib aktifkan GPS dan kembalikan false.
 */
export async function ensureGpsOrPrompt(
  reason: GpsPromptReason = 'select-location',
): Promise<boolean> {
  const enabled = await isGpsEnabled();
  const store = useCommuteStore.getState();
  if (enabled) {
    if (store.gpsPromptVisible) store.closeGpsPrompt();
    return true;
  }
  store.openGpsPrompt(reason);
  return false;
}
