import { Feather } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ALARM_CATEGORY_LABELS,
  BUILTIN_ALARM_SOUNDS,
  PREVIEW_DURATION_MS,
  previewAlarm,
  stopAlarm,
  type AlarmSoundCategory,
} from '../services/alarmService';
import { useCommuteStore } from '../store/useCommuteStore';
import { colors, space } from '../theme/tokens';
import type { CustomAlarmSound } from '../types/transit';

interface Props {
  visible: boolean;
  onClose: () => void;
}

type FilterCategory = 'all' | AlarmSoundCategory;

const ALL_BUILTIN = Object.values(BUILTIN_ALARM_SOUNDS);

const CATEGORY_FILTERS: { key: FilterCategory; label: string }[] = [
  { key: 'all', label: `Semua (${ALL_BUILTIN.length})` },
  { key: 'lembut', label: ALARM_CATEGORY_LABELS.lembut },
  { key: 'transit', label: ALARM_CATEGORY_LABELS.transit },
  { key: 'ceria', label: ALARM_CATEGORY_LABELS.ceria },
  { key: 'tegas', label: ALARM_CATEGORY_LABELS.tegas },
  { key: 'maskot', label: ALARM_CATEGORY_LABELS.maskot },
];

export function AlarmSoundPickerSheet({ visible, onClose }: Props) {
  const insets = useSafeAreaInsets();
  const selectedSoundId = useCommuteStore((s) => s.selectedSoundId);
  const setSelectedSoundId = useCommuteStore((s) => s.setSelectedSoundId);
  const customSounds = useCommuteStore((s) => s.customSounds);
  const addCustomSound = useCommuteStore((s) => s.addCustomSound);
  const removeCustomSound = useCommuteStore((s) => s.removeCustomSound);

  const [previewingId, setPreviewingId] = useState<string | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<FilterCategory>('all');
  const previewTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const filteredBuiltin = useMemo(() => {
    if (categoryFilter === 'all') return ALL_BUILTIN;
    return ALL_BUILTIN.filter((item) => item.category === categoryFilter);
  }, [categoryFilter]);

  const clearPreviewTimer = () => {
    if (previewTimerRef.current) {
      clearTimeout(previewTimerRef.current);
      previewTimerRef.current = null;
    }
  };

  useEffect(() => {
    if (!visible) {
      clearPreviewTimer();
    }
    return clearPreviewTimer;
  }, [visible]);

  const activePreviewId = visible ? previewingId : null;

  const handlePlayPreview = (soundId: string, customUri?: string | null) => {
    clearPreviewTimer();
    if (previewingId === soundId) {
      stopAlarm();
      setPreviewingId(null);
      return;
    }
    setPreviewingId(soundId);
    previewAlarm('sound', soundId, customUri);
    previewTimerRef.current = setTimeout(() => {
      previewTimerRef.current = null;
      setPreviewingId((cur) => (cur === soundId ? null : cur));
    }, PREVIEW_DURATION_MS + 150);
  };

  const handleSelect = (soundId: string) => {
    setSelectedSoundId(soundId);
  };

  const handlePickDocument = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: 'audio/*',
        copyToCacheDirectory: true,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const file = result.assets[0];
        const newId = addCustomSound({
          name: file.name.replace(/\.[^/.]+$/, ''),
          uri: file.uri,
        });
        setSelectedSoundId(newId);
        Alert.alert('Suara Ditambahkan', `Suara "${file.name}" berhasil ditambahkan dan dipilih sebagai alarm Anda.`);
      }
    } catch (e) {
      Alert.alert('Gagal Memilih File', e instanceof Error ? e.message : 'Tidak dapat membuka file audio.');
    }
  };

  const handleClose = () => {
    clearPreviewTimer();
    stopAlarm();
    setPreviewingId(null);
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" transparent={false} onRequestClose={handleClose}>
      <View style={[styles.root, { paddingTop: Math.max(insets.top, 16), paddingBottom: Math.max(insets.bottom, 16) }]}>
        {/* Header */}
        <View style={styles.header}>
          <View style={{ flex: 1, paddingRight: space.sm }}>
            <Text style={styles.title}>Pilihan Suara Alarm</Text>
            <Text style={styles.subtitle}>
              15 nada pilihan · Berbunyi berulang 1 menit lalu berhenti otomatis
            </Text>
          </View>
          <Pressable onPress={handleClose} hitSlop={10} style={styles.closeBtn} accessibilityLabel="Tutup">
            <Feather name="x" size={20} color={colors.ink} />
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={styles.scroll}>
          {/* Tombol Tambah Suara Custom */}
          <Pressable onPress={handlePickDocument} style={styles.addCustomBtn} accessibilityRole="button">
            <View style={styles.addIconWrap}>
              <Feather name="plus" size={18} color={colors.brand} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.addTitle}>Tambah Suara Custom</Text>
              <Text style={styles.addHint}>Pilih file audio (.mp3, .wav, .m4a) dari perangkat Anda</Text>
            </View>
            <Feather name="upload-cloud" size={18} color={colors.brand} />
          </Pressable>

          {/* Daftar Suara Custom Pengguna */}
          {customSounds.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>SUARA KUSTOM SAYA ({customSounds.length})</Text>
              <View style={styles.cardGroup}>
                {customSounds.map((item: CustomAlarmSound, index: number) => {
                  const isSelected = selectedSoundId === item.id;
                  const isPlaying = activePreviewId === item.id;
                  const isLast = index === customSounds.length - 1;
                  return (
                    <View
                      key={item.id}
                      style={[
                        styles.soundRow,
                        isSelected && styles.soundRowActive,
                        isLast && styles.soundRowLast,
                      ]}
                    >
                      <Pressable
                        onPress={() => handleSelect(item.id)}
                        style={styles.radioHitbox}
                        accessibilityRole="radio"
                        accessibilityState={{ checked: isSelected }}
                      >
                        <View style={[styles.radioOuter, isSelected && styles.radioOuterActive]}>
                          {isSelected && <View style={styles.radioInner} />}
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={[styles.soundName, isSelected && styles.soundNameActive]}>{item.name}</Text>
                          <Text style={styles.soundDesc}>File audio kustom perangkat</Text>
                        </View>
                      </Pressable>

                      <View style={styles.actionBtns}>
                        <Pressable
                          onPress={() => handlePlayPreview(item.id, item.uri)}
                          hitSlop={8}
                          style={[styles.playBtn, isPlaying && styles.playBtnActive]}
                          accessibilityLabel={isPlaying ? 'Hentikan tes' : 'Dengarkan nada'}
                        >
                          <Feather name={isPlaying ? 'square' : 'play'} size={14} color={isPlaying ? '#FFFFFF' : colors.brand} />
                        </Pressable>
                        <Pressable
                          onPress={() => {
                            Alert.alert('Hapus Suara', `Hapus "${item.name}" dari daftar suara kustom?`, [
                              { text: 'Batal', style: 'cancel' },
                              { text: 'Hapus', style: 'destructive', onPress: () => removeCustomSound(item.id) },
                            ]);
                          }}
                          hitSlop={8}
                          style={styles.trashBtn}
                          accessibilityLabel="Hapus suara ini"
                        >
                          <Feather name="trash-2" size={14} color={colors.inkMuted} />
                        </Pressable>
                      </View>
                    </View>
                  );
                })}
              </View>
            </View>
          )}

          {/* Daftar Suara Bawaan Kawalin (15 pilihan) */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>SUARA BAWAAN KAWALIN ({ALL_BUILTIN.length})</Text>

            {/* Filter Kategori */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.filterRow}
            >
              {CATEGORY_FILTERS.map((cat) => {
                const active = categoryFilter === cat.key;
                return (
                  <Pressable
                    key={cat.key}
                    onPress={() => setCategoryFilter(cat.key)}
                    style={[styles.filterChip, active && styles.filterChipActive]}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                  >
                    <Text style={[styles.filterChipText, active && styles.filterChipTextActive]}>
                      {cat.label}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            <View style={styles.cardGroup}>
              {filteredBuiltin.map((item, index) => {
                const isSelected = selectedSoundId === item.id;
                const isPlaying = activePreviewId === item.id;
                const isLast = index === filteredBuiltin.length - 1;
                return (
                  <View
                    key={item.id}
                    style={[
                      styles.soundRow,
                      isSelected && styles.soundRowActive,
                      isLast && styles.soundRowLast,
                    ]}
                  >
                    <Pressable
                      onPress={() => handleSelect(item.id)}
                      style={styles.radioHitbox}
                      accessibilityRole="radio"
                      accessibilityState={{ checked: isSelected }}
                    >
                      <View style={[styles.radioOuter, isSelected && styles.radioOuterActive]}>
                        {isSelected && <View style={styles.radioInner} />}
                      </View>
                      <View style={{ flex: 1 }}>
                        <View style={styles.nameRow}>
                          <Text style={[styles.soundName, isSelected && styles.soundNameActive]} numberOfLines={1}>
                            {item.name}
                          </Text>
                          <View style={[styles.catBadge, isSelected && styles.catBadgeActive]}>
                            <Text style={[styles.catBadgeText, isSelected && styles.catBadgeTextActive]}>
                              {ALARM_CATEGORY_LABELS[item.category]}
                            </Text>
                          </View>
                        </View>
                        <Text style={styles.soundDesc}>{item.desc}</Text>
                      </View>
                    </Pressable>

                    <Pressable
                      onPress={() => handlePlayPreview(item.id)}
                      hitSlop={8}
                      style={[styles.playBtn, isPlaying && styles.playBtnActive]}
                      accessibilityLabel={isPlaying ? 'Hentikan tes' : 'Dengarkan nada'}
                    >
                      <Feather name={isPlaying ? 'square' : 'play'} size={14} color={isPlaying ? '#FFFFFF' : colors.brand} />
                    </Pressable>
                  </View>
                );
              })}
            </View>
          </View>
        </ScrollView>

        {/* Footer Tombol Selesai */}
        <View style={styles.footer}>
          <Pressable onPress={handleClose} style={styles.doneBtn} accessibilityRole="button">
            <Text style={styles.doneBtnText}>Pilih & Selesai</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.paper },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.surface,
  },
  title: { fontSize: 18, fontWeight: '800', color: colors.ink },
  subtitle: { fontSize: 12, color: colors.inkSecondary, marginTop: 2 },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#F0F0EE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scroll: { padding: space.lg, gap: space.lg },
  addCustomBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    padding: space.md,
    backgroundColor: colors.brandTint,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.brand,
    borderRadius: 10,
  },
  addIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.brandTintBorder,
  },
  addTitle: { fontSize: 14, fontWeight: '800', color: colors.brand },
  addHint: { fontSize: 11, color: colors.inkSecondary, marginTop: 1 },
  section: { gap: space.sm },
  sectionTitle: { fontSize: 11, fontWeight: '800', letterSpacing: 0.8, color: colors.inkSecondary },
  filterRow: {
    flexDirection: 'row',
    gap: 6,
    paddingVertical: 2,
  },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  filterChipActive: {
    backgroundColor: colors.brand,
    borderColor: colors.brand,
  },
  filterChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.inkSecondary,
  },
  filterChipTextActive: {
    color: '#FFFFFF',
  },
  cardGroup: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    overflow: 'hidden',
  },
  soundRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: space.md,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    gap: space.sm,
  },
  soundRowLast: {
    borderBottomWidth: 0,
  },
  soundRowActive: {
    backgroundColor: '#FEF8F8',
  },
  radioHitbox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
  },
  radioOuter: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioOuterActive: {
    borderColor: colors.brand,
  },
  radioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.brand,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  soundName: { fontSize: 14, fontWeight: '700', color: colors.ink, flexShrink: 1 },
  soundNameActive: { color: colors.brand, fontWeight: '800' },
  catBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    backgroundColor: '#F3F3F0',
  },
  catBadgeActive: {
    backgroundColor: colors.brandTint,
  },
  catBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.inkSecondary,
  },
  catBadgeTextActive: {
    color: colors.brand,
  },
  soundDesc: { fontSize: 11, color: colors.inkSecondary, marginTop: 2 },
  actionBtns: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  playBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playBtnActive: {
    backgroundColor: colors.brand,
    borderColor: colors.brand,
  },
  trashBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footer: {
    paddingHorizontal: space.lg,
    paddingTop: space.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.surface,
  },
  doneBtn: {
    backgroundColor: colors.brand,
    borderRadius: 8,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  doneBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '800' },
});
