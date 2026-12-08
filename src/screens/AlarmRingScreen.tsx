import { Feather } from '@expo/vector-icons';
import { useKeepAwake } from 'expo-keep-awake';
import { useEffect, useState } from 'react';
import { Animated, BackHandler, Modal, Platform, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ModeBadge } from '../components/ModeBadge';
import { KawaMascot } from '../components/mascot/KawaMascot';
import { SlideToStop } from '../components/SlideToStop';
import { getStation, stopTerm } from '../data/stations';
import { formatRadius } from '../utils/haversine';
import {
  ALARM_DURATION_MS,
  SOUND_MODE_LABELS,
  getAlarmState,
  startAlarm,
  subscribeAlarmState,
  type AlarmPlaybackState,
} from '../services/alarmService';
import { dismissAlarm } from '../services/tripController';
import { useCommuteStore } from '../store/useCommuteStore';
import { space, tabular } from '../theme/tokens';

const ALARM_RED = '#DC2626';

function clock(d: Date) {
  return `${String(d.getHours()).padStart(2, '0')}.${String(d.getMinutes()).padStart(2, '0')}`;
}

function formatCountdown(ms: number) {
  const sec = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function AlarmRingScreen() {
  useKeepAwake();
  const insets = useSafeAreaInsets();
  const trip = useCommuteStore((s) => s.activeTrip);
  const ringingStage = useCommuteStore((s) => s.ringingStage);
  const [time, setTime] = useState(() => clock(new Date()));
  const [alarmState, setAlarmState] = useState<AlarmPlaybackState>(() => getAlarmState());
  const [remainingMs, setRemainingMs] = useState<number>(ALARM_DURATION_MS);

  const [popOpacity] = useState(() => new Animated.Value(0));
  const [popScale] = useState(() => new Animated.Value(0.95));

  const stage = trip && ringingStage != null ? trip.stages[ringingStage] : null;
  const soundMode = trip?.config.soundMode;

  useEffect(() => {
    popOpacity.setValue(0);
    popScale.setValue(0.95);
    Animated.parallel([
      Animated.timing(popOpacity, {
        toValue: 1,
        duration: 220,
        useNativeDriver: true,
      }),
      Animated.spring(popScale, {
        toValue: 1,
        friction: 8,
        tension: 90,
        useNativeDriver: true,
      }),
    ]).start();
  }, [ringingStage, popOpacity, popScale]);

  useEffect(() => {
    return subscribeAlarmState((next) => {
      setAlarmState(next);
      if (next.isRinging && next.startedAt != null) {
        setRemainingMs(Math.max(0, next.durationMs - (Date.now() - next.startedAt)));
      } else if (next.autoStopped) {
        setRemainingMs(0);
      }
    });
  }, []);

  // Hitung mundur 1 menit saat alarm berbunyi berulang.
  useEffect(() => {
    if (!alarmState.isRinging || alarmState.startedAt == null) return;
    const startedAt = alarmState.startedAt;
    const durationMs = alarmState.durationMs;
    const tick = () => {
      setRemainingMs(Math.max(0, durationMs - (Date.now() - startedAt)));
    };
    tick();
    const id = setInterval(tick, 500);
    return () => clearInterval(id);
  }, [alarmState.isRinging, alarmState.startedAt, alarmState.durationMs]);

  // Pastikan alarm berbunyi walau app baru dibuka dari notifikasi (idempoten).
  // Jangan mulai ulang jika alarm untuk tahap ini sudah selesai otomatis 1 menit.
  useEffect(() => {
    if (soundMode && !getAlarmState().autoStopped) {
      startAlarm(soundMode, trip?.config.soundId, trip?.config.customSoundUri);
    }
  }, [soundMode, ringingStage, trip?.config.soundId, trip?.config.customSoundUri]);

  // Tombol back Android tidak boleh mematikan alarm — hanya Slide-to-Stop.
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => true);
    const t = setInterval(() => setTime(clock(new Date())), 10_000);
    return () => {
      sub.remove();
      clearInterval(t);
    };
  }, []);

  if (!trip || !stage) return null;

  const station = getStation(stage.stationId);
  const isFinal = stage.kind === 'final';
  const isStop = stage.kind === 'stop';
  const next = !isFinal ? trip.stages[(ringingStage ?? 0) + 1] : null;
  const stopLabel = stopTerm(station.mode); // 'Stasiun' atau 'Halte'

  // Teks jarak/stasiun dinamis sesuai pemicu alarm (1-3 stasiun atau 500m-2km)
  const leadText =
    trip.trackingStatusUI === 'TUNNEL_ESTIMATION'
      ? 'Sebentar lagi'
      : stage.triggerMode === 'station'
        ? `${stage.stationOffset ?? 1} ${stopLabel.toLowerCase()} lagi`
        : `${formatRadius(stage.radius)} lagi`;

  const targetKindText = isFinal
    ? stage.totalStops && stage.totalStops > 1
      ? `${stopLabel} Tujuan Akhir`
      : `${stopLabel} Tujuan`
    : isStop
      ? `${stopLabel} Tujuan ${stage.stopNumber ?? 1}/${stage.totalStops ?? 2}`
      : `${stopLabel} Transit`;

  const kickerText = `Bangun! ${leadText} sampai ${targetKindText} —`;

  const slideLabel = isFinal
    ? 'Geser untuk matikan alarm'
    : isStop
      ? 'Geser matikan & lanjut tujuan'
      : 'Geser matikan & lanjut transit';

  const popupContent = (
    <Animated.View
      style={[
        styles.root,
        {
          backgroundColor: ALARM_RED,
          paddingTop: insets.top + space.lg,
          paddingBottom: Math.max(insets.bottom, space.lg) + space.md,
          opacity: popOpacity,
          transform: [{ scale: popScale }],
        },
      ]}
    >
      {/* Top Bar: Jam & Mode Suara + Hitung Mundur 1 Menit */}
      <View style={styles.top}>
        <Text style={styles.clock}>{time}</Text>
        <View style={styles.modeRow}>
          <Feather
            name={
              alarmState.autoStopped
                ? 'volume-x'
                : trip.config.soundMode === 'vibrate'
                  ? 'smartphone'
                  : trip.config.soundMode === 'earphone'
                    ? 'headphones'
                    : 'volume-2'
            }
            size={14}
            color="rgba(255,255,255,0.9)"
          />
          <Text style={[styles.modeText, tabular]}>
            {alarmState.autoStopped
              ? 'Berhenti otomatis (1 menit)'
              : `${SOUND_MODE_LABELS[trip.config.soundMode]?.title ?? 'Suara + Getar'} · ${formatCountdown(remainingMs)}`}
          </Text>
        </View>
      </View>

      {/* Konten Utama: Maskot Kawa + Nama Stasiun + Info Turun/Transit */}
      <View style={styles.center} accessible accessibilityLiveRegion="assertive">
        <View style={styles.kawaAlertWrap}>
          <KawaMascot
            expression="shouting"
            size={112}
            animated
            soundEnabled={false}
          />
        </View>

        <Text style={styles.kicker}>{kickerText}</Text>

        <Text style={styles.station} adjustsFontSizeToFit numberOfLines={3}>
          {station.name.toUpperCase()}
        </Text>

        <View style={styles.badgeRow}>
          <ModeBadge mode={station.mode} size="md" inverted />
          <Text style={styles.line}>{stage.lineName}</Text>
        </View>

        {isFinal ? (
          <Text style={styles.sub}>
            Siap-siap turun. Periksa kembali barang bawaan Anda.
          </Text>
        ) : (
          <View style={styles.nextBox}>
            <Feather name="repeat" size={18} color="#FFFFFF" />
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={styles.nextText}>{stage.nextHint ?? 'Siap-siap turun untuk transit.'}</Text>
              {next && (
                <Text style={styles.nextSub}>
                  Alarm berikutnya: {getStation(next.stationId).name}
                </Text>
              )}
            </View>
          </View>
        )}
      </View>

      {/* Kontrol Geser untuk Matikan Alarm */}
      <SlideToStop
        key={`slide-stage-${ringingStage}`}
        label={slideLabel}
        onComplete={() => dismissAlarm()}
        tint={ALARM_RED}
      />
    </Animated.View>
  );

  // Di perangkat mobile (Android/iOS), tampilkan sebagai Modal layar penuh agar
  // selalu muncul di atas sheet/dialog apa pun yang sedang terbuka.
  if (Platform.OS !== 'web') {
    return (
      <Modal
        visible
        animationType="fade"
        transparent={false}
        statusBarTranslucent
        presentationStyle="overFullScreen"
        onRequestClose={() => undefined}
      >
        {popupContent}
      </Modal>
    );
  }

  // Di web, tampilkan sebagai overlay layar penuh di dalam PhoneFrame.
  return <View style={styles.webOverlay}>{popupContent}</View>;
}

const styles = StyleSheet.create({
  webOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 9999,
    backgroundColor: ALARM_RED,
  },
  root: {
    flex: 1,
    paddingHorizontal: space.xl,
    justifyContent: 'space-between',
  },
  top: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  clock: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '800',
    ...tabular,
  },
  modeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  modeText: {
    color: 'rgba(255,255,255,0.9)',
    fontSize: 13,
    fontWeight: '700',
  },
  center: {
    gap: space.md,
  },
  kawaAlertWrap: {
    alignSelf: 'center',
    padding: 6,
    borderRadius: 68,
    backgroundColor: 'rgba(255,255,255,0.18)',
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.45)',
    marginBottom: space.sm,
  },
  kicker: {
    color: '#FFFFFF',
    fontSize: 18,
    lineHeight: 24,
    fontWeight: '800',
    letterSpacing: 0.3,
    textTransform: 'uppercase',
  },
  station: {
    color: '#FFFFFF',
    fontSize: 52,
    lineHeight: 56,
    fontWeight: '900',
    letterSpacing: -1.5,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
  },
  line: {
    color: 'rgba(255,255,255,0.9)',
    fontSize: 15,
    fontWeight: '700',
  },
  sub: {
    color: 'rgba(255,255,255,0.92)',
    fontSize: 17,
    fontWeight: '600',
    lineHeight: 24,
    marginTop: space.md,
  },
  nextBox: {
    flexDirection: 'row',
    gap: space.md,
    marginTop: space.md,
    padding: space.lg,
    borderRadius: 10,
    backgroundColor: 'rgba(0,0,0,0.14)',
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.4)',
  },
  nextText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
    lineHeight: 22,
  },
  nextSub: {
    color: 'rgba(255,255,255,0.82)',
    fontSize: 14,
    fontWeight: '600',
  },
});
