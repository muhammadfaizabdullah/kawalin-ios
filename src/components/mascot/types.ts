import type { StyleProp, ViewStyle } from 'react-native';

/**
 * 8 Status Ekspresi Resmi Maskot Kawa sesuai State Machine Kawalin:
 * - idle: Pernapasan & kedipan natural saat menunggu rute
 * - happy: Konfirmasi berhasil ("Mantap! Alarm berhasil diaktifkan!")
 * - alarm_active: Pelacakan aktif ("Siap! Aku akan menemanimu sampai tujuan.")
 * - shouting: Peringatan tujuan dekat ("Awas! Tujuanmu sudah dekat!")
 * - wake_up: Membangunkan pengguna ("Bangun! Sebentar lagi sampai, jangan sampai kelewatan!")
 * - angry: Peringatan keras / bahaya ("Hei! Jangan sampai kelewatan lagi!")
 * - confused: Ragu / belum ada tujuan ("Tujuanmu yang mana, nih?")
 * - celebrate: Tiba di tujuan / gembira ("Yeay! Kamu berhasil sampai tujuan!")
 */
export type KawaExpression =
  | 'idle'
  | 'happy'
  | 'alarm_active'
  | 'shouting'
  | 'wake_up'
  | 'angry'
  | 'confused'
  | 'celebrate';

/**
 * 5 Bentuk Viseme Mulut untuk Sinkronisasi Suara & Gerakan Mulut:
 * - REST: Mulut tertutup santai (saat jeda kata atau diam)
 * - OPEN: Mulut terbuka sedang (vokal A, E)
 * - WIDE: Mulut terbuka lebar (seruan keras, vokal vokal vokal bertekanan)
 * - ROUND: Mulut membulat (vokal O, U)
 * - SMILE: Mulut tersenyum terbuka (vokal I, ekspresi ceria)
 */
export type KawaViseme = 'REST' | 'OPEN' | 'WIDE' | 'ROUND' | 'SMILE';

/**
 * Pemetaan Index Numeric untuk Rive State Machine Input (Number Input "expression")
 */
export const KAWA_EXPRESSION_INDEX: Record<KawaExpression, number> = {
  idle: 0,
  happy: 1,
  alarm_active: 2,
  shouting: 3,
  wake_up: 4,
  angry: 5,
  confused: 6,
  celebrate: 7,
};

/**
 * Pemetaan Index Numeric untuk Rive State Machine Input (Number Input "viseme")
 */
export const KAWA_VISEME_INDEX: Record<KawaViseme, number> = {
  REST: 0,
  OPEN: 1,
  WIDE: 2,
  ROUND: 3,
  SMILE: 4,
};

/**
 * Spesifikasi Input Rive State Machine
 */
export interface KawaRiveStateInputs {
  /** 0: IDLE, 1: HAPPY, 2: ALARM_ACTIVE, 3: SHOUTING, 4: WAKE_UP, 5: ANGRY, 6: CONFUSED, 7: CELEBRATE */
  expressionIndex: number;
  /** 0: REST, 1: OPEN, 2: WIDE, 3: ROUND, 4: SMILE */
  visemeIndex: number;
  /** True saat audio sedang berbicara, False saat hening */
  isSpeaking: boolean;
  /** Trigger kedipan mata */
  blinkTrigger?: boolean;
}

export interface KawaKeyframe {
  timeMs: number;
  viseme: KawaViseme;
  amp: number;
}

export interface KawaVoiceLine {
  id: KawaExpression;
  text: string;
  durationMs: number;
  audioFile: any;
  keyframes: KawaKeyframe[];
}

export interface KawaMascotProps {
  /** Ekspresi karakter Kawa */
  expression: KawaExpression;
  /** Apakah animasi breathing, blinking & lip-sync aktif */
  animated?: boolean;
  /** Apakah pemutaran suara diperbolehkan */
  soundEnabled?: boolean;
  /** Otomatis memutar audio voice-over saat ekspresi berubah */
  autoPlayVoice?: boolean;
  /** Ukuran komponen: 'sm' (72px), 'md' (120px), 'lg' (180px), 'xl' (240px), atau angka pixel kustom */
  size?: 'sm' | 'md' | 'lg' | 'xl' | number;
  /** Tampilkan balon percakapan teks di atas/samping Kawa */
  showSpeechBubble?: boolean;
  /** Teks kustom untuk balon percakapan (default menggunakan naskah suara Kawa) */
  customText?: string;
  /** Callback saat audio selesai berbicara */
  onVoiceEnd?: () => void;
  /** Callback saat avatar Kawa diketuk */
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
}
