import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import * as Haptics from 'expo-haptics';
import {
  AndroidImportance,
  AndroidNotificationPriority,
  AndroidNotificationVisibility,
  scheduleNotificationAsync,
  setNotificationChannelAsync,
  setNotificationHandler,
} from 'expo-notifications';
import { Platform, Vibration } from 'react-native';
import type { SoundMode } from '../types/transit';

export const ALARM_CHANNEL_ID = 'kawalin-arrival';

/** Durasi maksimal alarm berbunyi berulang: tepat 1 menit (60 detik) lalu berhenti otomatis. */
export const ALARM_DURATION_MS = 60_000;

/** Durasi uji dengar (preview) nada alarm. */
export const PREVIEW_DURATION_MS = 3_500;

/** Pola tegas berulang: panjang–jeda–panjang–jeda–sangat panjang. Mudah dikenali di saku. */
const VIBRATION_PATTERN = [0, 900, 450, 900, 450, 1400, 900];

export type AlarmSoundCategory = 'lembut' | 'transit' | 'ceria' | 'tegas' | 'maskot';

export const ALARM_CATEGORY_LABELS: Record<AlarmSoundCategory, string> = {
  lembut: 'Lembut',
  transit: 'Transit',
  ceria: 'Ceria',
  tegas: 'Tegas',
  maskot: 'Maskot',
};

export interface AlarmSoundMeta {
  id: string;
  name: string;
  desc: string;
  category: AlarmSoundCategory;
  source: any;
}

export const BUILTIN_ALARM_SOUNDS: Record<string, AlarmSoundMeta> = {
  chime_soft: {
    id: 'chime_soft',
    name: 'Embun Pagi',
    desc: 'Arpeggio lonceng lembut dengan harmoni hangat',
    category: 'lembut',
    source: require('../../assets/sounds/alarm_soft.wav'),
  },
  transit_chime: {
    id: 'transit_chime',
    name: 'Jingle Stasiun MRT',
    desc: 'Melodi chime khas stasiun kereta modern',
    category: 'transit',
    source: require('../../assets/sounds/alarm_chime.wav'),
  },
  sunrise_marimba: {
    id: 'sunrise_marimba',
    name: 'Marimba Matahari Terbit',
    desc: 'Ritme marimba tropis yang cerah dan menyegarkan',
    category: 'ceria',
    source: require('../../assets/sounds/alarm_marimba.wav'),
  },
  crystal_harp: {
    id: 'crystal_harp',
    name: 'Harpa Kristal',
    desc: 'Petikan harpa mengalir tenang penuh gemerlap',
    category: 'lembut',
    source: require('../../assets/sounds/alarm_harp.wav'),
  },
  piano_morning: {
    id: 'piano_morning',
    name: 'Piano Pagi Cerah',
    desc: 'Akor piano akustik hangat pembangkit semangat',
    category: 'ceria',
    source: require('../../assets/sounds/alarm_piano.wav'),
  },
  kalimba_breeze: {
    id: 'kalimba_breeze',
    name: 'Kalimba Senja',
    desc: 'Petikan kalimba merdu dan nyaman di telinga',
    category: 'lembut',
    source: require('../../assets/sounds/alarm_kalimba.wav'),
  },
  lofi_chords: {
    id: 'lofi_chords',
    name: 'Lo-Fi Chill Wakeup',
    desc: 'Akor Rhodes jazz santai bergaya lo-fi',
    category: 'lembut',
    source: require('../../assets/sounds/alarm_lofi.wav'),
  },
  music_box: {
    id: 'music_box',
    name: 'Kotak Musik Klasik',
    desc: 'Dentingan kotak musik jernih penuh nostalgia',
    category: 'lembut',
    source: require('../../assets/sounds/alarm_musicbox.wav'),
  },
  zen_gong: {
    id: 'zen_gong',
    name: 'Lonceng Zen',
    desc: 'Resonansi mangkuk tibet & lonceng damai',
    category: 'lembut',
    source: require('../../assets/sounds/alarm_zen.wav'),
  },
  digital_beep: {
    id: 'digital_beep',
    name: 'Komuter Pulse',
    desc: 'Pulsa digital modern berirama jernih dan tegas',
    category: 'transit',
    source: require('../../assets/sounds/alarm_digital.wav'),
  },
  alarm_horn: {
    id: 'alarm_horn',
    name: 'Klakson Kereta Ekspres',
    desc: 'Akor terompet ganda khas kereta komuter',
    category: 'transit',
    source: require('../../assets/sounds/alarm_horn.wav'),
  },
  retro_arcade: {
    id: 'retro_arcade',
    name: 'Chiptune Semangat',
    desc: 'Melodi arcade 8-bit ceria penuh energi',
    category: 'ceria',
    source: require('../../assets/sounds/alarm_arcade.wav'),
  },
  radar_classic: {
    id: 'radar_classic',
    name: 'Radar Tegas',
    desc: 'Sinyal radar klasik yang ampuh membangunkan',
    category: 'tegas',
    source: require('../../assets/sounds/alarm_radar.wav'),
  },
  siren_urgent: {
    id: 'siren_urgent',
    name: 'Siaga Cepat (Anti Bablas)',
    desc: 'Peringatan dua nada lantang untuk tidur pulas',
    category: 'tegas',
    source: require('../../assets/sounds/alarm_urgent.wav'),
  },
  kawa_voice: {
    id: 'kawa_voice',
    name: 'Suara Maskot Kawa',
    desc: '“Bangun! Sebentar lagi sampai tujuan!”',
    category: 'maskot',
    source: require('../../assets/audio/kawa/kawa_wakeup.wav'),
  },
};

export const SOUND_MODE_LABELS: Record<SoundMode, { title: string; hint: string }> = {
  sound: { title: 'Suara + Getar', hint: 'Nada alarm (otomatis lewat headset bila terhubung) + getar' },
  vibrate: { title: 'Getar Saja', hint: 'Hanya getar tanpa suara, tenang di saku' },
  earphone: { title: 'Suara + Getar', hint: 'Nada alarm (otomatis lewat headset bila terhubung) + getar' },
  speaker: { title: 'Suara + Getar', hint: 'Nada alarm (otomatis lewat headset bila terhubung) + getar' },
};

export interface AlarmPlaybackState {
  isRinging: boolean;
  startedAt: number | null;
  durationMs: number;
  autoStopped: boolean;
}

type AlarmStateListener = (state: AlarmPlaybackState) => void;

let player: AudioPlayer | null = null;
let isRinging = false;
let isPreviewing = false;
let ringStartedAt: number | null = null;
let autoStopped = false;
let previewTimer: ReturnType<typeof setTimeout> | null = null;
let alarmDurationTimer: ReturnType<typeof setTimeout> | null = null;
const listeners = new Set<AlarmStateListener>();

function emitState(): void {
  const snapshot: AlarmPlaybackState = {
    isRinging: isRinging && !isPreviewing,
    startedAt: isPreviewing ? null : ringStartedAt,
    durationMs: ALARM_DURATION_MS,
    autoStopped,
  };
  listeners.forEach((fn) => fn(snapshot));
}

export function getAlarmState(): AlarmPlaybackState {
  return {
    isRinging: isRinging && !isPreviewing,
    startedAt: isPreviewing ? null : ringStartedAt,
    durationMs: ALARM_DURATION_MS,
    autoStopped,
  };
}

export function subscribeAlarmState(listener: AlarmStateListener): () => void {
  listeners.add(listener);
  listener(getAlarmState());
  return () => {
    listeners.delete(listener);
  };
}

/**
 * Konfigurasi audio:
 * Memutar audio dengan mode duckOthers saat headset/earphone tersambung,
 * dan volume penuh bila tanpa headset.
 */
async function configureAudio() {
  await setAudioModeAsync({
    playsInSilentMode: true,
    shouldPlayInBackground: true,
    interruptionMode: 'duckOthers',
    allowsRecording: false,
    shouldRouteThroughEarpiece: false,
  });
}

export function resolveAlarmSource(soundId?: string, customUri?: string | null) {
  if (customUri) {
    return { uri: customUri };
  }
  const id = soundId ?? 'chime_soft';
  return BUILTIN_ALARM_SOUNDS[id]?.source ?? BUILTIN_ALARM_SOUNDS['chime_soft'].source;
}

function clearTimers(): void {
  if (previewTimer) {
    clearTimeout(previewTimer);
    previewTimer = null;
  }
  if (alarmDurationTimer) {
    clearTimeout(alarmDurationTimer);
    alarmDurationTimer = null;
  }
}

function releasePlayer(): void {
  if (player) {
    try {
      player.pause();
      player.remove();
    } catch {
      // player sudah dilepas
    }
    player = null;
  }
}

async function beginPlayback(
  mode: SoundMode,
  soundId: string,
  customUri?: string | null,
): Promise<void> {
  Vibration.vibrate(VIBRATION_PATTERN, true);
  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => undefined);

  if (mode === 'vibrate') return;
  try {
    await configureAudio();
    releasePlayer();
    const source = resolveAlarmSource(soundId, customUri);
    player = createAudioPlayer(source);
    player.loop = true;
    player.volume = 1.0;
    player.play();
  } catch {
    // Audio gagal — getar tetap berjalan sebagai fallback.
  }
}

/**
 * Menyalakan alarm kedatangan yang berulang terus-menerus selama 1 menit (60 detik)
 * lalu berhenti otomatis.
 */
export async function startAlarm(
  mode: SoundMode = 'sound',
  soundId: string = 'chime_soft',
  customUri?: string | null,
): Promise<void> {
  // Jika preview sedang berjalan, hentikan dulu agar alarm sungguhan mengambil alih.
  if (isPreviewing) {
    stopAlarm();
  }
  if (isRinging) return;

  clearTimers();
  isRinging = true;
  isPreviewing = false;
  autoStopped = false;
  ringStartedAt = Date.now();
  emitState();

  // Berhenti otomatis setelah tepat 1 menit (60.000 ms) berulang terus.
  alarmDurationTimer = setTimeout(() => {
    alarmDurationTimer = null;
    isRinging = false;
    isPreviewing = false;
    ringStartedAt = null;
    autoStopped = true;
    Vibration.cancel();
    releasePlayer();
    emitState();
  }, ALARM_DURATION_MS);

  await beginPlayback(mode, soundId, customUri);
}

export function stopAlarm(): void {
  clearTimers();
  isRinging = false;
  isPreviewing = false;
  ringStartedAt = null;
  autoStopped = false;
  Vibration.cancel();
  releasePlayer();
  emitState();
}

/** Uji nada 3,5 detik dari layar pengaturan, pemilih suara, atau beranda. */
export async function previewAlarm(
  mode: SoundMode = 'sound',
  soundId: string = 'chime_soft',
  customUri?: string | null,
): Promise<void> {
  stopAlarm();
  isRinging = true;
  isPreviewing = true;
  await beginPlayback(mode, soundId, customUri);
  previewTimer = setTimeout(stopAlarm, PREVIEW_DURATION_MS);
}

export async function configureNotifications(): Promise<void> {
  setNotificationHandler({
    // Saat app terbuka, AlarmRingScreen sudah tampil — notifikasi cukup masuk daftar.
    handleNotification: async () => ({
      shouldShowBanner: false,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });
  if (Platform.OS === 'android') {
    await setNotificationChannelAsync(ALARM_CHANNEL_ID, {
      name: 'Alarm kedatangan',
      description: 'Berbunyi saat Anda mendekati stasiun atau halte tujuan atau transit.',
      importance: AndroidImportance.MAX,
      vibrationPattern: VIBRATION_PATTERN,
      lockscreenVisibility: AndroidNotificationVisibility.PUBLIC,
      bypassDnd: true,
      sound: 'default',
      lightColor: '#E1251B',
    });
  }
}

export async function notifyArrival(title: string, body: string): Promise<void> {
  try {
    await scheduleNotificationAsync({
      content: {
        title,
        body,
        sound: 'default',
        priority: AndroidNotificationPriority.MAX,
        data: { type: 'arrival' },
      },
      trigger: Platform.OS === 'android' ? { channelId: ALARM_CHANNEL_ID } : null,
    });
  } catch {
    // Izin notifikasi ditolak — alarm audio/getar tetap berjalan.
  }
}
