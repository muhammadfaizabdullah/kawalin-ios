import { Feather } from '@expo/vector-icons';
import { KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { stopTerm } from '../data/stations';
import { colors, modeColors, space, type } from '../theme/tokens';
import type { Station, TransitMode } from '../types/transit';
import { StationBrowser } from './StationBrowser';

interface Props {
  visible: boolean;
  currentDestinationId?: string;
  excludeIds?: string[];
  allowedMode?: TransitMode | null;
  title?: string;
  subtitle?: string;
  onClose: () => void;
  onSelect: (s: Station) => void;
}

export function StationPickerSheet({
  visible,
  currentDestinationId,
  excludeIds,
  allowedMode,
  title = 'Pilih Stasiun / Halte',
  subtitle,
  onClose,
  onSelect,
}: Props) {
  const insets = useSafeAreaInsets();
  const term = stopTerm(allowedMode, false);

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={[styles.root, { paddingTop: insets.top, paddingBottom: insets.bottom }]}
      >
        <View style={styles.header}>
          <View style={{ flex: 1, gap: 2 }}>
            <View style={styles.titleRow}>
              <Text style={type.title}>{title}</Text>
              {allowedMode && (
                <View style={[styles.modePill, { backgroundColor: modeColors[allowedMode] }]}>
                  <Text style={styles.modePillText}>{allowedMode}</Text>
                </View>
              )}
            </View>
            {subtitle ? (
              <Text style={type.caption}>{subtitle}</Text>
            ) : allowedMode ? (
              <Text style={type.caption}>Hanya menampilkan {term} {allowedMode} sesuai rute</Text>
            ) : (
              <Text style={type.caption}>Pilih stasiun atau halte di Jabodetabek</Text>
            )}
          </View>
          <Pressable onPress={onClose} hitSlop={12} style={styles.close} accessibilityLabel="Tutup">
            <Feather name="x" size={22} color={colors.ink} />
          </Pressable>
        </View>

        <StationBrowser
          onSelect={onSelect}
          excludeId={currentDestinationId}
          excludeIds={excludeIds}
          allowedMode={allowedMode}
          placeholder={allowedMode ? `Cari ${term} ${allowedMode}...` : 'Cari stasiun atau halte...'}
        />
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.paper,
    maxWidth: 414,
    width: '100%',
    alignSelf: 'center',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: space.lg,
    paddingTop: space.lg,
    paddingBottom: space.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  modePill: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 4 },
  modePillText: { color: '#FFFFFF', fontSize: 11, fontWeight: '900' },
  close: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
  },
});
