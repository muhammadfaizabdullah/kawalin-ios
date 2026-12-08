import { createAudioPlayer, type AudioPlayer } from 'expo-audio';
import { Platform } from 'react-native';
import { getKawaVoiceLine } from './kawaAudioData';
import type { KawaExpression, KawaViseme } from './types';

export type VisemeCallback = (viseme: KawaViseme, amp: number) => void;
export type StateCallback = (isSpeaking: boolean) => void;

class KawaAudioPlayerService {
  private activePlayer: AudioPlayer | null = null;
  private htmlAudio: HTMLAudioElement | null = null;
  private timelineTimer: ReturnType<typeof setInterval> | null = null;
  private endTimeout: ReturnType<typeof setTimeout> | null = null;
  private isCurrentlySpeaking = false;
  private currentViseme: KawaViseme = 'REST';
  private currentExpression: KawaExpression | null = null;

  private visemeListeners: Set<VisemeCallback> = new Set();
  private stateListeners: Set<StateCallback> = new Set();

  /**
   * Daftarkan listener untuk perubahan viseme mulut
   */
  public onVisemeChange(cb: VisemeCallback): () => void {
    this.visemeListeners.add(cb);
    // Langsung beri nilai viseme saat ini
    cb(this.currentViseme, 0);
    return () => {
      this.visemeListeners.delete(cb);
    };
  }

  /**
   * Daftarkan listener untuk status berbicara (speaking / idle)
   */
  public onStateChange(cb: StateCallback): () => void {
    this.stateListeners.add(cb);
    cb(this.isCurrentlySpeaking);
    return () => {
      this.stateListeners.delete(cb);
    };
  }

  public getViseme(): KawaViseme {
    return this.currentViseme;
  }

  public isSpeaking(): boolean {
    return this.isCurrentlySpeaking;
  }

  private notifyViseme(viseme: KawaViseme, amp: number) {
    this.currentViseme = viseme;
    this.visemeListeners.forEach((cb) => cb(viseme, amp));
  }

  private notifySpeaking(speaking: boolean) {
    this.isCurrentlySpeaking = speaking;
    this.stateListeners.forEach((cb) => cb(speaking));
  }

  /**
   * Hentikan suara dan kembalikan mulut ke posisi REST
   */
  public stop() {
    if (this.timelineTimer) {
      clearInterval(this.timelineTimer);
      this.timelineTimer = null;
    }
    if (this.endTimeout) {
      clearTimeout(this.endTimeout);
      this.endTimeout = null;
    }

    if (this.activePlayer) {
      try {
        this.activePlayer.pause();
        this.activePlayer.remove();
      } catch {
        // noop
      }
      this.activePlayer = null;
    }

    if (this.htmlAudio) {
      try {
        this.htmlAudio.pause();
        this.htmlAudio.currentTime = 0;
      } catch {
        // noop
      }
      this.htmlAudio = null;
    }

    this.currentExpression = null;
    this.notifyViseme('REST', 0);
    this.notifySpeaking(false);
  }

  /**
   * Putar audio ekspresi Kawa dan jalankan sinkronisasi gerakan mulut
   */
  public async playVoice(
    expression: KawaExpression,
    options?: {
      soundEnabled?: boolean;
      onEnd?: () => void;
    },
  ): Promise<void> {
    const soundEnabled = options?.soundEnabled ?? true;

    // Hentikan audio sebelumnya agar tidak tumpang tindih
    this.stop();

    const voiceLine = getKawaVoiceLine(expression);
    if (!voiceLine) {
      options?.onEnd?.();
      return;
    }

    this.currentExpression = expression;
    this.notifySpeaking(true);

    const startTime = Date.now();
    const keyframes = voiceLine.keyframes;
    let nextIdx = 0;

    // Timer timeline lip-sync (berjalan setiap 25ms untuk akurasi tinggi)
    this.timelineTimer = setInterval(() => {
      const elapsed = Date.now() - startTime;

      while (nextIdx < keyframes.length && keyframes[nextIdx].timeMs <= elapsed) {
        this.notifyViseme(keyframes[nextIdx].viseme, keyframes[nextIdx].amp);
        nextIdx++;
      }

      if (elapsed >= voiceLine.durationMs) {
        this.stop();
        options?.onEnd?.();
      }
    }, 25);

    // Timeout pengaman untuk memastikan audio berhenti jika timer meleset
    this.endTimeout = setTimeout(() => {
      this.stop();
      options?.onEnd?.();
    }, voiceLine.durationMs + 100);

    // Jika suara di-mute oleh pengaturan pengguna, timeline lip-sync tetap jalan tanpa audio
    if (!soundEnabled) {
      return;
    }

    try {
      if (Platform.OS === 'web') {
        // Pada web, gunakan Web Audio atau HTMLAudioElement untuk kompatibilitas offline penuh
        let srcUrl: string | null = null;
        if (typeof voiceLine.audioFile === 'string') {
          srcUrl = voiceLine.audioFile;
        } else if (voiceLine.audioFile && typeof voiceLine.audioFile.default === 'string') {
          srcUrl = voiceLine.audioFile.default;
        } else if (voiceLine.audioFile && typeof voiceLine.audioFile.uri === 'string') {
          srcUrl = voiceLine.audioFile.uri;
        }

        if (srcUrl) {
          const audio = new Audio(srcUrl);
          this.htmlAudio = audio;
          await audio.play().catch(() => undefined);
        } else {
          // Fallback expo-audio di web
          const p = createAudioPlayer(voiceLine.audioFile);
          this.activePlayer = p;
          p.play();
        }
      } else {
        // Pada native iOS/Android, gunakan expo-audio
        const p = createAudioPlayer(voiceLine.audioFile);
        this.activePlayer = p;
        p.play();
      }
    } catch {
      // Jika audio gagal dimuat, animasi lip-sync tetap berjalan
    }
  }
}

export const kawaAudio = new KawaAudioPlayerService();
