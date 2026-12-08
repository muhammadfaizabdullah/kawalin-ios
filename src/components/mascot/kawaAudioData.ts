import timelineData from './kawaTimelineData.json';
import type { KawaExpression, KawaKeyframe, KawaVoiceLine } from './types';

/**
 * Pemetaan Audio File Lokal Offline untuk setiap suara Kawa
 */
export const KAWA_AUDIO_FILES: Record<Exclude<KawaExpression, 'idle'>, any> = {
  happy: require('../../../assets/audio/kawa/kawa_happy.wav'),
  alarm_active: require('../../../assets/audio/kawa/kawa_alarm_active.wav'),
  shouting: require('../../../assets/audio/kawa/kawa_shouting.wav'),
  wake_up: require('../../../assets/audio/kawa/kawa_wakeup.wav'),
  angry: require('../../../assets/audio/kawa/kawa_angry.wav'),
  confused: require('../../../assets/audio/kawa/kawa_confused.wav'),
  celebrate: require('../../../assets/audio/kawa/kawa_celebrate.wav'),
};

/**
 * Pemetaan Gambar Avatar Kawa untuk 8 State Visual
 */
export const KAWA_AVATAR_IMAGES: Record<KawaExpression, any> = {
  idle: require('../../../assets/maskot/avatars/kawa_happy.png'),
  happy: require('../../../assets/maskot/avatars/kawa_happy.png'),
  alarm_active: require('../../../assets/maskot/avatars/kawa_alarm_active.png'),
  shouting: require('../../../assets/maskot/avatars/kawa_shouting.png'),
  wake_up: require('../../../assets/maskot/avatars/kawa_wakeup.png'),
  angry: require('../../../assets/maskot/avatars/kawa_angry.png'),
  confused: require('../../../assets/maskot/avatars/kawa_confused.png'),
  celebrate: require('../../../assets/maskot/avatars/kawa_celebrate.png'),
};

/**
 * Teks Naskah Resmi untuk masing-masing suara Kawa
 */
export const KAWA_VOICE_SCRIPTS: Record<KawaExpression, string> = {
  idle: 'Halo! Aku Kawa, siap menemani perjalananmu!',
  happy: 'Mantap! Alarm berhasil diaktifkan!',
  alarm_active: 'Siap! Aku akan menemanimu sampai tujuan.',
  shouting: 'Awas! Tujuanmu sudah dekat!',
  wake_up: 'Bangun! Sebentar lagi sampai, jangan sampai kelewatan!',
  angry: 'Hei! Jangan sampai kelewatan lagi!',
  confused: 'Tujuanmu yang mana, nih?',
  celebrate: 'Yeay! Kamu berhasil sampai tujuan!',
};

/**
 * Mengambil data suara dan keyframe lip-sync untuk suatu ekspresi
 */
export function getKawaVoiceLine(expression: KawaExpression): KawaVoiceLine | null {
  if (expression === 'idle') return null;

  // Handle key 'wake_up' vs 'wakeup'
  const key = expression === 'wake_up' ? 'wakeup' : expression;
  const raw = (timelineData as Record<string, any>)[key];

  if (!raw) return null;

  return {
    id: expression,
    text: KAWA_VOICE_SCRIPTS[expression],
    durationMs: raw.durationMs,
    audioFile: KAWA_AUDIO_FILES[expression],
    keyframes: raw.keyframes as KawaKeyframe[],
  };
}
