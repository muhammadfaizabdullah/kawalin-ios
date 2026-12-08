import { Feather } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';
import { findStation } from '../data/stations';
import { space } from '../theme/tokens';

interface Props {
  /** Nama stasiun bawah tanah yang terdeteksi (opsional, untuk detail pesan). */
  stationNames?: string[];
}

/**
 * Mengecek daftar ID stasiun dan mengembalikan nama-nama stasiun MRT bawah tanah.
 */
export function getMrtUndergroundNames(stationIds: (string | null | undefined)[]): string[] {
  const seen = new Set<string>();
  const names: string[] = [];
  for (const id of stationIds) {
    if (!id || seen.has(id)) continue;
    seen.add(id);
    const st = findStation(id);
    if (st?.mode === 'MRT' && st.trackType === 'underground') {
      names.push(st.name);
    }
  }
  return names;
}

/**
 * Banner informasi khusus rute MRT bawah tanah (Senayan Mastercard – Bundaran HI).
 * Memberitahu pengguna bahwa sinyal GPS terbatas di terowongan dan Kawalin
 * otomatis beralih ke mode estimasi waktu terowongan sebagai cadangan.
 */
export function MrtUndergroundNotice({ stationNames }: Props) {
  const stationLabel =
    stationNames && stationNames.length > 0
      ? ` (${stationNames.slice(0, 2).join(', ')}${stationNames.length > 2 ? ', dll.' : ''})`
      : '';

  return (
    <View style={styles.box} accessible accessibilityRole="text">
      <View style={styles.iconWrap}>
        <Feather name="alert-triangle" size={15} color="#B45309" />
      </View>
      <View style={styles.textWrap}>
        <Text style={styles.title}>Info Jalur MRT Bawah Tanah</Text>
        <Text style={styles.body}>
          Segmen bawah tanah{stationLabel} memiliki sinyal GPS terbatas sehingga lokasi tidak dapat akurat 100%. Kawalin otomatis mengaktifkan{' '}
          <Text style={styles.bold}>Mode Estimasi Terowongan</Text> sebagai cadangan (±90 dtk sebelum tiba).
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: space.sm,
    backgroundColor: '#FFFBEB',
    borderWidth: 1,
    borderColor: '#FDE68A',
    borderRadius: 8,
    padding: space.md,
  },
  iconWrap: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#FEF3C7',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  textWrap: {
    flex: 1,
    gap: 3,
  },
  title: {
    fontSize: 12,
    fontWeight: '800',
    color: '#92400E',
  },
  body: {
    fontSize: 11.5,
    lineHeight: 16,
    color: '#92400E',
  },
  bold: {
    fontWeight: '800',
  },
});
