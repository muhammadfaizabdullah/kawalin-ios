import { Feather } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AlarmSoundPickerSheet } from '../components/AlarmSoundPickerSheet';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { ModeBadge } from '../components/ModeBadge';
import { SegmentedControl } from '../components/SegmentedControl';
import { findStation } from '../data/stations';
import { BUILTIN_ALARM_SOUNDS, SOUND_MODE_LABELS, previewAlarm } from '../services/alarmService';
import { requestTrip } from '../services/tripController';
import { useCommuteStore } from '../store/useCommuteStore';
import { colors, modeColors, space, tabular, type } from '../theme/tokens';
import type { RadiusOption, SavedCommute } from '../types/transit';
import { formatRadius } from '../utils/haversine';

const RADIUS_OPTIONS: { value: RadiusOption; label: string }[] = [
  { value: 500, label: '500m' },
  { value: 1000, label: '1km' },
  { value: 2000, label: '2km' },
];

export function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const defaultRadius = useCommuteStore((s) => s.defaultRadius);
  const setDefaultRadius = useCommuteStore((s) => s.setDefaultRadius);
  const savedCommutes = useCommuteStore((s) => s.savedCommutes);
  const removeCommute = useCommuteStore((s) => s.removeCommute);
  const gpsStatus = useCommuteStore((s) => s.gpsStatus);
  const selectedSoundId = useCommuteStore((s) => s.selectedSoundId);
  const customSounds = useCommuteStore((s) => s.customSounds);
  const showSnackbar = useCommuteStore((s) => s.showSnackbar);

  const [soundPickerOpen, setSoundPickerOpen] = useState(false);
  const [confirmStartCommute, setConfirmStartCommute] = useState<SavedCommute | null>(null);
  const [deleteCommuteTarget, setDeleteCommuteTarget] = useState<SavedCommute | null>(null);

  const selectedSoundMeta = useMemo(() => {
    const custom = customSounds.find((c) => c.id === selectedSoundId);
    if (custom) return { name: custom.name, isCustom: true, uri: custom.uri };
    const builtin = BUILTIN_ALARM_SOUNDS[selectedSoundId] ?? BUILTIN_ALARM_SOUNDS['chime_soft'];
    return { name: builtin.name, isCustom: false, uri: null };
  }, [selectedSoundId, customSounds]);

  const handleActivateCommute = (c: SavedCommute) => {
    setConfirmStartCommute(c);
  };

  const handleConfirmStartCommute = () => {
    if (!confirmStartCommute) return;
    const c = confirmStartCommute;
    setConfirmStartCommute(null);
    const commuteSoundId = c.soundId ?? selectedSoundId;
    const commuteCustomUri = customSounds.find((s) => s.id === commuteSoundId)?.uri ?? null;
    requestTrip({
      originId: c.originId,
      destinationId: c.destinationId,
      destinations: c.destinations ?? [{ stationId: c.destinationId, radius: c.radius }],
      radius: c.radius,
      soundMode: c.soundMode,
      soundId: commuteSoundId,
      customSoundUri: commuteCustomUri,
      autoTransit: c.autoTransit,
    });
  };

  const handleDeleteCommute = (c: SavedCommute) => {
    setDeleteCommuteTarget(c);
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      {/* ── Top Bar ─────────────────────────────────────────── */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Pengaturan</Text>
        <Text style={styles.headerSub}>Preferensi Komuter & Personalisasi</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        {/* ── 1. Preferensi Alarm Default ──────────────────────── */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Feather name="bell" size={16} color={colors.brand} />
            <Text style={type.heading}>Preferensi Alarm Default</Text>
          </View>
          <Text style={type.caption}>
            Setelan bawaan radius dan suara alarm setiap kali Anda membuat rute perjalanan baru.
          </Text>

          {/* Default Radius */}
          <View style={styles.settingItem}>
            <Text style={type.label}>Radius Kedatangan Default</Text>
            <SegmentedControl
              options={RADIUS_OPTIONS}
              value={defaultRadius}
              onChange={setDefaultRadius}
              accessibilityLabel="Radius alarm default"
            />
          </View>

          {/* Pilihan Suara Alarm */}
          <View style={styles.settingItem}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text style={type.label}>Nada Suara Alarm Aktif</Text>
              <Pressable
                onPress={() => previewAlarm('sound', selectedSoundId, selectedSoundMeta.uri)}
                hitSlop={8}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}
                accessibilityLabel="Tes alarm"
              >
                <Feather name="play" size={13} color={colors.brand} />
                <Text style={{ fontSize: 12, fontWeight: '700', color: colors.brand }}>Tes Alarm</Text>
              </Pressable>
            </View>

            <Pressable
              onPress={() => setSoundPickerOpen(true)}
              style={styles.soundCardBtn}
              accessibilityRole="button"
            >
              <View style={styles.soundBadge}>
                <Feather name="music" size={16} color={colors.brand} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.soundCardName}>
                  {selectedSoundMeta.name} {selectedSoundMeta.isCustom ? '(Kustom)' : ''}
                </Text>
                <Text style={styles.soundCardDesc}>
                  {selectedSoundMeta.isCustom ? 'File kustom dari perangkat' : 'Nada bawaan Kawalin'} · Ketuk untuk ganti / upload
                </Text>
              </View>
              <Feather name="chevron-right" size={18} color={colors.inkSecondary} />
            </Pressable>
          </View>
        </View>

        {/* ── 2. Kelola Alarm Lokasi Tersimpan ─────────────────── */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Feather name="bookmark" size={16} color={colors.brand} />
            <Text style={type.heading}>Alarm Lokasi Tersimpan ({savedCommutes.length})</Text>
          </View>
          <Text style={type.caption}>
            Daftar alarm cepat yang dapat Anda aktifkan 1-kali ketuk dari halaman Beranda.
          </Text>

          {savedCommutes.length === 0 ? (
            <Text style={[type.caption, { fontStyle: 'italic', paddingVertical: 8 }]}>
              Belum ada alarm tersimpan. Simpan alarm dari rute di halaman Beranda.
            </Text>
          ) : (
            <View style={styles.commutesList}>
              {savedCommutes.map((c) => {
                const dest = findStation(c.destinationId);
                const origin = findStation(c.originId);
                if (!dest) return null;

                return (
                  <View key={c.id} style={styles.commuteItem}>
                    <View style={styles.commuteLeft}>
                      <View style={styles.commuteTop}>
                        <Text style={styles.commuteLabel}>{c.label}</Text>
                        <ModeBadge mode={dest.mode} />
                      </View>
                      <Text style={styles.commuteRoute} numberOfLines={1}>
                        {origin ? `${origin.name} → ` : ''}{dest.name}
                      </Text>
                      <Text style={[styles.commuteMeta, tabular]}>
                        Radius {formatRadius(c.radius)} · {SOUND_MODE_LABELS[c.soundMode].title}
                      </Text>
                    </View>

                    <View style={styles.commuteActions}>
                      <Pressable
                        onPress={() => handleActivateCommute(c)}
                        style={[styles.activateBtn, { backgroundColor: modeColors[dest.mode] }]}
                        accessibilityLabel={`Aktifkan alarm ${c.label}`}
                      >
                        <Feather name="play" size={13} color={colors.onInk} />
                        <Text style={styles.activateBtnText}>Mulai</Text>
                      </Pressable>
                      <Pressable
                        onPress={() => handleDeleteCommute(c)}
                        hitSlop={8}
                        style={styles.deleteBtn}
                        accessibilityLabel={`Hapus alarm ${c.label}`}
                      >
                        <Feather name="trash-2" size={15} color={colors.inkSecondary} />
                      </Pressable>
                    </View>
                  </View>
                );
              })}
            </View>
          )}
        </View>

        {/* ── 3. Status Sistem & Privasi ───────────────────────── */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Feather name="shield" size={16} color={colors.ink} />
            <Text style={type.heading}>Privasi & Sistem Offline</Text>
          </View>
          <View style={styles.privacyItem}>
            <Feather name="cpu" size={14} color={colors.inkSecondary} />
            <Text style={styles.privacyText}>
              Perhitungan Geofencing (Haversine) berjalan 100% lokal di CPU ponsel tanpa mengirim koordinat GPS ke server manapun.
            </Text>
          </View>
          <View style={styles.privacyItem}>
            <Feather name="map-pin" size={14} color={colors.inkSecondary} />
            <Text style={styles.privacyText}>
              Status Sinyal GPS: <Text style={{ fontWeight: '800' }}>{gpsStatus.toUpperCase()}</Text>
            </Text>
          </View>
          <View style={styles.versionRow}>
            <Text style={styles.versionText}>Kawalin v1.2.0</Text>
            <Text style={styles.versionText}>Sahabat Perjalanan Jabodetabek</Text>
          </View>
        </View>
      </ScrollView>

      {/* Sheet Pemilih Nada Suara Alarm & Custom */}
      <AlarmSoundPickerSheet
        visible={soundPickerOpen}
        onClose={() => setSoundPickerOpen(false)}
      />

      {/* Modal Dialog Konfirmasi Mulai Alarm Tersimpan */}
      <ConfirmDialog
        visible={!!confirmStartCommute}
        title="Jalankan Alarm Favorit?"
        message={`Mulai perjalanan untuk rute "${confirmStartCommute?.label ?? ''}" (${findStation(confirmStartCommute?.originId ?? '')?.name ?? 'Asal'} → ${findStation(confirmStartCommute?.destinationId ?? '')?.name ?? 'Tujuan'})?`}
        confirmText="Mulai Alarm"
        cancelText="Batal"
        isDestructive={false}
        icon="play"
        onConfirm={handleConfirmStartCommute}
        onCancel={() => setConfirmStartCommute(null)}
      />

      {/* Modal Dialog Konfirmasi Hapus Alarm Tersimpan */}
      <ConfirmDialog
        visible={!!deleteCommuteTarget}
        title="Hapus Alarm Tersimpan?"
        message={`Apakah Anda yakin ingin menghapus rute "${deleteCommuteTarget?.label ?? ''}" (${findStation(deleteCommuteTarget?.originId ?? '')?.name ?? 'Asal'} → ${findStation(deleteCommuteTarget?.destinationId ?? '')?.name ?? 'Tujuan'}) dari daftar tersimpan?`}
        confirmText="Hapus"
        cancelText="Batal"
        isDestructive
        icon="trash-2"
        onConfirm={() => {
          if (deleteCommuteTarget) {
            removeCommute(deleteCommuteTarget.id);
            showSnackbar(`Alarm "${deleteCommuteTarget.label}" berhasil dihapus.`, 'success');
            setDeleteCommuteTarget(null);
          }
        }}
        onCancel={() => setDeleteCommuteTarget(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.paper,
  },
  header: {
    paddingHorizontal: space.lg,
    paddingTop: space.sm,
    paddingBottom: space.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.surface,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: -0.8,
    color: colors.ink,
  },
  headerSub: {
    fontSize: 12,
    color: colors.inkSecondary,
    marginTop: 2,
  },
  scroll: {
    padding: space.md,
    gap: space.md,
    paddingBottom: 40,
  },
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    padding: space.md,
    gap: space.sm,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
  },
  settingItem: {
    gap: 6,
    marginTop: 4,
  },
  soundCardBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    padding: space.md,
    backgroundColor: colors.paper,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    marginTop: 4,
  },
  soundBadge: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.brandTint,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.brandTintBorder,
  },
  soundCardName: { fontSize: 14, fontWeight: '700', color: colors.ink },
  soundCardDesc: { fontSize: 11, color: colors.inkSecondary, marginTop: 2 },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    gap: space.md,
  },
  switchLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.ink,
  },
  auditionBox: {
    marginTop: space.sm,
    gap: space.sm,
  },
  auditionStage: {
    paddingVertical: space.md,
    backgroundColor: colors.paper,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  expChipsRow: {
    flexDirection: 'row',
    gap: 8,
    paddingVertical: 4,
  },
  expChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: colors.paper,
    borderWidth: 1,
    borderColor: colors.border,
  },
  expChipActive: {
    backgroundColor: colors.brand,
    borderColor: colors.brand,
  },
  expChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.ink,
  },
  expChipTextActive: {
    color: '#FFFFFF',
  },
  commutesList: {
    gap: 8,
    marginTop: 4,
  },
  commuteItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.paper,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    padding: space.md,
  },
  commuteLeft: {
    flex: 1,
    gap: 2,
  },
  commuteTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  commuteLabel: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.ink,
  },
  commuteRoute: {
    fontSize: 13,
    color: colors.inkSecondary,
    fontWeight: '600',
  },
  commuteMeta: {
    fontSize: 11,
    color: colors.inkSecondary,
  },
  commuteActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    marginLeft: space.sm,
  },
  activateBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.brand,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
  },
  activateBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.onInk,
  },
  deleteBtn: {
    padding: 6,
  },
  privacyItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: space.sm,
  },
  privacyText: {
    fontSize: 12,
    color: colors.inkSecondary,
    lineHeight: 17,
    flex: 1,
  },
  versionRow: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: space.sm,
    gap: 2,
  },
  versionText: {
    fontSize: 10,
    color: colors.inkSecondary,
    textAlign: 'center',
  },
});
