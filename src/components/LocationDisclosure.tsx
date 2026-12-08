import { Feather } from '@expo/vector-icons';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, space, type } from '../theme/tokens';

interface Props {
  visible: boolean;
  onAccept: () => void;
  onDecline: () => void;
}

const POINTS: { icon: keyof typeof Feather.glyphMap; title: string; body: string }[] = [
  {
    icon: 'map-pin',
    title: 'Lokasi hanya dipakai selama alarm aktif',
    body: 'Kawalin menghitung jarak Anda ke stasiun atau halte tujuan. Begitu alarm dimatikan, pelacakan berhenti.',
  },
  {
    icon: 'lock',
    title: 'Tetap jalan saat layar terkunci',
    body: 'Agar alarm berbunyi saat HP di saku, pilih “Izinkan sepanjang waktu” di layar izin berikutnya.',
  },
  {
    icon: 'wifi-off',
    title: 'Tidak dikirim ke mana pun',
    body: 'Semua perhitungan dilakukan di HP Anda secara offline. Tidak ada data lokasi yang diunggah.',
  },
  {
    icon: 'bell',
    title: 'Ada notifikasi selama perjalanan',
    body: 'Notifikasi “Menuju …” tampil di bilah status agar sistem tidak menghentikan alarm.',
  },
];

/**
 * Prominent Disclosure — wajib tampil SEBELUM pop-up izin lokasi latar belakang OS
 * (kebijakan Google Play untuk ACCESS_BACKGROUND_LOCATION).
 */
export function LocationDisclosure({ visible, onAccept, onDecline }: Props) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onDecline} statusBarTranslucent>
      <View style={[styles.root, { paddingTop: insets.top + space.lg, paddingBottom: Math.max(insets.bottom, space.lg) }]}>
        <ScrollView contentContainerStyle={styles.content}>
          <Text style={type.label}>Sebelum mulai</Text>
          <Text style={styles.title}>Kawalin perlu lokasi Anda, juga saat layar terkunci.</Text>
          <View style={styles.list}>
            {POINTS.map((p, i) => (
              <View key={p.title} style={styles.item}>
                <Text style={styles.num}>{String(i + 1).padStart(2, '0')}</Text>
                <View style={{ flex: 1, gap: 4 }}>
                  <View style={styles.itemHead}>
                    <Feather name={p.icon} size={16} color={colors.ink} />
                    <Text style={type.heading}>{p.title}</Text>
                  </View>
                  <Text style={[type.caption, { fontSize: 14, lineHeight: 20 }]}>{p.body}</Text>
                </View>
              </View>
            ))}
          </View>
        </ScrollView>

        <View style={styles.actions}>
          <Pressable onPress={onAccept} style={({ pressed }) => [styles.primary, pressed && { opacity: 0.85 }]} accessibilityRole="button">
            <Text style={styles.primaryText}>Lanjutkan</Text>
          </Pressable>
          <Pressable onPress={onDecline} style={styles.secondary} accessibilityRole="button">
            <Text style={styles.secondaryText}>Nanti saja</Text>
          </Pressable>
        </View>
      </View>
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
  content: { paddingHorizontal: space.xl, gap: space.md },
  title: { fontSize: 30, lineHeight: 34, fontWeight: '800', letterSpacing: -1, color: colors.ink },
  list: { marginTop: space.lg, borderTopWidth: 1, borderTopColor: colors.ink },
  item: { flexDirection: 'row', gap: space.lg, paddingVertical: space.lg, borderBottomWidth: 1, borderBottomColor: colors.border },
  num: { fontSize: 13, fontWeight: '800', color: colors.inkSecondary, fontVariant: ['tabular-nums'], width: 22, marginTop: 2 },
  itemHead: { flexDirection: 'row', alignItems: 'center', gap: space.sm, flexWrap: 'wrap' },
  actions: { paddingHorizontal: space.xl, paddingTop: space.md, gap: space.xs },
  primary: { height: 60, borderRadius: 8, backgroundColor: colors.brand, alignItems: 'center', justifyContent: 'center' },
  primaryText: { color: colors.onInk, fontSize: 18, fontWeight: '800' },
  secondary: { height: 48, alignItems: 'center', justifyContent: 'center' },
  secondaryText: { fontSize: 15, fontWeight: '700', color: colors.inkSecondary },
});
