import { Feather } from '@expo/vector-icons';
import { useState } from 'react';
import {
  Alert,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { findStation } from '../data/stations';
import { SOUND_MODE_LABELS } from '../services/alarmService';
import { useCommuteStore } from '../store/useCommuteStore';
import { colors, space, tabular, type } from '../theme/tokens';
import type {
  AlarmTriggerMode,
  DestinationTarget,
  RadiusOption,
  SoundMode,
  StationOffsetOption,
} from '../types/transit';
import { formatRadius } from '../utils/haversine';
import { ModeBadge } from './ModeBadge';

interface Props {
  visible: boolean;
  originId: string | null;
  destinationId: string;
  destinations?: DestinationTarget[];
  radius: RadiusOption;
  triggerMode?: AlarmTriggerMode;
  stationOffset?: StationOffsetOption;
  soundMode: SoundMode;
  soundId?: string;
  autoTransit: boolean;
  onClose: () => void;
  onSaved?: (label: string) => void;
}

const PRESET_LABELS = ['Kantor', 'Rumah', 'Kampus', 'Stasiun Asal'];

export function SaveAlarmModal({
  visible,
  originId,
  destinationId,
  destinations,
  radius,
  triggerMode,
  stationOffset,
  soundMode,
  soundId,
  autoTransit,
  onClose,
  onSaved,
}: Props) {
  const insets = useSafeAreaInsets();
  const saveCommute = useCommuteStore((s) => s.saveCommute);
  const [label, setLabel] = useState('Kantor');
  const [customLabel, setCustomLabel] = useState('');
  const [isCustom, setIsCustom] = useState(false);

  const dest = findStation(destinationId);
  const origin = findStation(originId);

  if (!dest) return null;

  const handleSave = () => {
    const finalLabel = isCustom ? customLabel.trim() : label;
    if (!finalLabel) {
      Alert.alert('Label Kosong', 'Beri nama untuk alarm tersimpan ini (misal: Kantor atau Rumah).');
      return;
    }

    saveCommute({
      label: finalLabel,
      originId: originId ?? 'krl-manggarai',
      destinationId,
      destinations: destinations ?? [
        {
          stationId: destinationId,
          radius,
          triggerMode: triggerMode ?? 'distance',
          stationOffset: stationOffset ?? 1,
        },
      ],
      radius,
      triggerMode,
      stationOffset,
      soundMode,
      soundId,
      autoTransit,
    });

    onSaved?.(finalLabel);
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, space.md) }]}>
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.titleRow}>
              <Feather name="bookmark" size={18} color={colors.brand} />
              <Text style={type.heading}>Simpan Alarm Lokasi</Text>
            </View>
            <Pressable onPress={onClose} hitSlop={10} style={styles.closeBtn}>
              <Feather name="x" size={20} color={colors.inkSecondary} />
            </Pressable>
          </View>

          {/* Rute Ringkas */}
          <View style={styles.summaryCard}>
            <View style={styles.summaryRow}>
              <Text style={type.label}>TUJUAN ALARM</Text>
              <View style={styles.inline}>
                <ModeBadge mode={dest.mode} />
                <Text style={styles.destName} numberOfLines={1}>
                  {dest.mode === 'TJ' ? 'Halte' : 'Stasiun'} {dest.name}
                </Text>
              </View>
            </View>
            {origin && (
              <Text style={styles.originSub}>
                Dari: {origin.mode === 'TJ' ? 'Halte' : 'Stasiun'} {origin.name}
              </Text>
            )}
            <View style={styles.metaBadgeRow}>
              <View style={styles.metaBadge}>
                <Feather name="bell" size={11} color={colors.inkSecondary} />
                <Text style={[styles.metaText, tabular]}>Radius {formatRadius(radius)}</Text>
              </View>
              <View style={styles.metaBadge}>
                <Feather name="volume-2" size={11} color={colors.inkSecondary} />
                <Text style={styles.metaText}>{SOUND_MODE_LABELS[soundMode].title}</Text>
              </View>
            </View>
          </View>

          {/* Pemilih Label Preset */}
          <View style={styles.section}>
            <Text style={type.label}>Pilih Label / Nama Alarm</Text>
            <View style={styles.presetsWrap}>
              {PRESET_LABELS.map((p) => {
                const active = !isCustom && label === p;
                return (
                  <Pressable
                    key={p}
                    onPress={() => {
                      setIsCustom(false);
                      setLabel(p);
                    }}
                    style={[styles.presetChip, active && styles.presetChipActive]}
                  >
                    <Text style={[styles.presetText, active && styles.presetTextActive]}>{p}</Text>
                  </Pressable>
                );
              })}
              <Pressable
                onPress={() => setIsCustom(true)}
                style={[styles.presetChip, isCustom && styles.presetChipActive]}
              >
                <Text style={[styles.presetText, isCustom && styles.presetTextActive]}>Kustom...</Text>
              </Pressable>
            </View>

            {isCustom && (
              <TextInput
                value={customLabel}
                onChangeText={setCustomLabel}
                placeholder="Misal: Kampus Depok, Kos, Pasar..."
                placeholderTextColor={colors.inkSecondary}
                style={styles.customInput}
                autoFocus
                maxLength={30}
              />
            )}
          </View>

          {/* Tombol Simpan */}
          <Pressable onPress={handleSave} style={styles.saveBtn} accessibilityRole="button">
            <Feather name="bookmark" size={18} color={colors.onInk} />
            <Text style={styles.saveBtnText}>Simpan</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(20, 20, 19, 0.45)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    padding: space.lg,
    gap: space.md,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
  },
  closeBtn: {
    padding: 4,
  },
  summaryCard: {
    backgroundColor: colors.paper,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    padding: space.md,
    gap: 6,
  },
  summaryRow: {
    gap: 4,
  },
  inline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
  },
  destName: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.ink,
  },
  originSub: {
    fontSize: 12,
    color: colors.inkSecondary,
  },
  metaBadgeRow: {
    flexDirection: 'row',
    gap: space.sm,
    marginTop: 4,
  },
  metaBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.surface,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: colors.border,
  },
  metaText: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.ink,
  },
  section: {
    gap: space.sm,
  },
  presetsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  presetChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.paper,
  },
  presetChipActive: {
    backgroundColor: colors.brand,
    borderColor: colors.brand,
  },
  presetText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.ink,
  },
  presetTextActive: {
    color: colors.onInk,
  },
  customInput: {
    backgroundColor: colors.paper,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 6,
    paddingHorizontal: space.md,
    paddingVertical: 10,
    fontSize: 14,
    color: colors.ink,
  },
  saveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
    backgroundColor: colors.brand,
    paddingVertical: 14,
    borderRadius: 8,
    marginTop: 4,
  },
  saveBtnText: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.onInk,
  },
});
