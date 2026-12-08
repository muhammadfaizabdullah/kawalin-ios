import { Feather } from '@expo/vector-icons';
import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useCommuteStore } from '../store/useCommuteStore';
import { colors, space } from '../theme/tokens';
import { isGpsEnabled, openLocationSettings } from '../utils/gpsGuard';

export function GpsRequiredModal() {
  const visible = useCommuteStore((s) => s.gpsPromptVisible);
  const reason = useCommuteStore((s) => s.gpsPromptReason);
  const closeGpsPrompt = useCommuteStore((s) => s.closeGpsPrompt);
  const showSnackbar = useCommuteStore((s) => s.showSnackbar);
  const [checking, setChecking] = useState(false);

  if (!visible) return null;

  const handleEnableGps = async () => {
    setChecking(true);
    try {
      const enabled = await openLocationSettings();
      if (enabled) {
        closeGpsPrompt();
        showSnackbar('GPS aktif! Anda siap memilih lokasi & menyalakan alarm.', 'success');
      }
    } finally {
      setChecking(false);
    }
  };

  const handleRecheck = async () => {
    setChecking(true);
    try {
      const enabled = await isGpsEnabled();
      if (enabled) {
        closeGpsPrompt();
        showSnackbar('GPS sudah aktif!', 'success');
      } else {
        showSnackbar('GPS masih mati. Aktifkan Lokasi di HP Anda terlebih dahulu.', 'error');
      }
    } finally {
      setChecking(false);
    }
  };

  const message =
    reason === 'select-location'
      ? 'Untuk memilih lokasi awal atau stasiun/halte tujuan, fitur Lokasi (GPS) di HP Anda harus diaktifkan terlebih dahulu.'
      : 'Kawalin membutuhkan fitur Lokasi (GPS) aktif agar dapat mendeteksi posisi Anda dan membunyikan alarm sebelum sampai tujuan.';

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={closeGpsPrompt}
    >
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <View style={styles.iconWrap}>
            <Feather name="map-pin" size={26} color={colors.brand} />
          </View>

          <Text style={styles.title}>Aktifkan Lokasi (GPS)</Text>
          <Text style={styles.message}>{message}</Text>

          <View style={styles.actions}>
            <Pressable
              onPress={handleEnableGps}
              disabled={checking}
              style={({ pressed }) => [styles.primaryBtn, pressed && { opacity: 0.85 }]}
              accessibilityRole="button"
            >
              <Feather name="navigation" size={16} color="#FFFFFF" />
              <Text style={styles.primaryBtnText}>
                {checking ? 'Memeriksa...' : 'Nyalakan Lokasi / GPS'}
              </Text>
            </Pressable>

            <View style={styles.secondaryRow}>
              <Pressable
                onPress={handleRecheck}
                disabled={checking}
                style={({ pressed }) => [styles.secondaryBtn, pressed && { opacity: 0.8 }]}
                accessibilityRole="button"
              >
                <Feather name="refresh-cw" size={14} color={colors.ink} />
                <Text style={styles.secondaryBtnText}>Sudah Aktif</Text>
              </Pressable>

              <Pressable
                onPress={closeGpsPrompt}
                style={({ pressed }) => [styles.ghostBtn, pressed && { opacity: 0.8 }]}
                accessibilityRole="button"
              >
                <Text style={styles.ghostBtnText}>Nanti Saja</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(20, 20, 19, 0.58)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: space.xl,
  },
  card: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: space.xl,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  iconWrap: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.brandTint,
    borderWidth: 1,
    borderColor: colors.brandTintBorder,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: space.md,
  },
  title: {
    fontSize: 18,
    fontWeight: '900',
    color: colors.ink,
    textAlign: 'center',
    marginBottom: space.xs,
  },
  message: {
    fontSize: 13.5,
    lineHeight: 20,
    color: colors.inkSecondary,
    textAlign: 'center',
    marginBottom: space.lg,
  },
  actions: {
    width: '100%',
    gap: space.sm,
  },
  primaryBtn: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.brand,
    borderRadius: 10,
    paddingVertical: 13,
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  secondaryRow: {
    flexDirection: 'row',
    gap: space.sm,
  },
  secondaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.paper,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingVertical: 11,
  },
  secondaryBtnText: {
    color: colors.ink,
    fontSize: 13,
    fontWeight: '700',
  },
  ghostBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
    paddingVertical: 11,
  },
  ghostBtnText: {
    color: colors.inkSecondary,
    fontSize: 13,
    fontWeight: '700',
  },
});
