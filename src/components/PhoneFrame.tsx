import { Feather } from '@expo/vector-icons';
import type { ReactNode } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme/tokens';

interface Props {
  children: ReactNode;
}

/**
 * Bingkai HP (Smartphone Mockup Frame) untuk tampilan monitor/desktop web.
 * Pada native iOS/Android, komponen ini langsung merender children tanpa bingkai.
 */
export function PhoneFrame({ children }: Props) {
  if (Platform.OS !== 'web') {
    return <>{children}</>;
  }

  return (
    <View style={styles.backdrop}>
      {/* Header Studio Desktop */}
      <View style={styles.studioHeader}>
        <View style={styles.badgeRow}>
          <View style={styles.brandBadge}>
            <Text style={styles.brandTitle}>KAWALIN</Text>
            <Text style={styles.brandSub}>Sahabat Perjalanan Jabodetabek</Text>
          </View>
          <View style={styles.modeTags}>
            <Text style={[styles.tag, { borderColor: '#E1251B', color: '#E1251B' }]}>KRL</Text>
            <Text style={[styles.tag, { borderColor: '#005596', color: '#005596' }]}>MRT</Text>
            <Text style={[styles.tag, { borderColor: '#F37021', color: '#F37021' }]}>LRT</Text>
            <Text style={[styles.tag, { borderColor: '#0099D8', color: '#0099D8' }]}>TJ</Text>
          </View>
        </View>
      </View>

      {/* Kontainer HP dengan tombol samping */}
      <View style={styles.phoneOuterWrap}>
        {/* Tombol fisik samping kiri (Volume & Action) */}
        <View style={styles.leftButtons}>
          <View style={styles.btnAction} />
          <View style={styles.btnVolume} />
          <View style={styles.btnVolume} />
        </View>

        {/* Chassis Bodi HP */}
        <View style={styles.chassis}>
          {/* Bezel Hitam Dalam */}
          <View style={styles.bezel}>
            {/* Layar HP */}
            <View style={styles.screen}>
              {/* Dynamic Island / Notch Pill */}
              <View style={styles.dynamicIsland} pointerEvents="none">
                <View style={styles.cameraLens} />
                <View style={styles.sensorDot} />
              </View>

              {/* Konten Aplikasi */}
              <View style={styles.appViewport}>{children}</View>

              {/* Home Indicator Bar */}
              <View style={styles.homeIndicatorWrap} pointerEvents="none">
                <View style={styles.homeIndicator} />
              </View>
            </View>
          </View>
        </View>

        {/* Tombol fisik samping kanan (Power) */}
        <View style={styles.rightButtons}>
          <View style={styles.btnPower} />
        </View>
      </View>

      {/* Petunjuk Interaksi Desktop */}
      <View style={styles.studioFooter}>
        <Feather name="mouse-pointer" size={13} color="#8E8E93" />
        <Text style={styles.footerText}>
          Tampilan Simulator HP · Geser Slider dengan drag mouse · Scroll daftar stasiun & halte secara alami
        </Text>
      </View>
    </View>
  );
}

const PHONE_WIDTH = 390;
const PHONE_HEIGHT = 812;

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    minHeight: '100vh' as unknown as number,
    backgroundColor: '#18181B',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 24,
    paddingHorizontal: 16,
  },
  studioHeader: {
    marginBottom: 16,
    alignItems: 'center',
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  brandBadge: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
  },
  brandTitle: {
    fontSize: 16,
    fontWeight: '900',
    letterSpacing: 1.5,
    color: '#EF4444',
  },
  brandSub: {
    fontSize: 12,
    fontWeight: '600',
    color: '#A1A1AA',
  },
  modeTags: {
    flexDirection: 'row',
    gap: 6,
  },
  tag: {
    fontSize: 10,
    fontWeight: '800',
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderWidth: 1,
    borderRadius: 4,
    backgroundColor: '#27272A',
  },
  phoneOuterWrap: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  leftButtons: {
    gap: 10,
    marginRight: 0,
    alignItems: 'flex-end',
  },
  btnAction: {
    width: 3.5,
    height: 26,
    backgroundColor: '#3F3F46',
    borderTopLeftRadius: 2,
    borderBottomLeftRadius: 2,
  },
  btnVolume: {
    width: 3.5,
    height: 48,
    backgroundColor: '#3F3F46',
    borderTopLeftRadius: 2,
    borderBottomLeftRadius: 2,
  },
  rightButtons: {
    marginLeft: 0,
    alignItems: 'flex-start',
  },
  btnPower: {
    width: 3.5,
    height: 72,
    backgroundColor: '#3F3F46',
    borderTopRightRadius: 2,
    borderBottomRightRadius: 2,
  },
  chassis: {
    width: PHONE_WIDTH + 24,
    height: PHONE_HEIGHT + 24,
    borderRadius: 54,
    backgroundColor: '#27272A',
    padding: 3,
    borderWidth: 2,
    borderColor: '#3F3F46',
    boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.75), 0 0 0 1px rgba(255, 255, 255, 0.08)' as unknown as undefined,
  },
  bezel: {
    flex: 1,
    backgroundColor: '#09090B',
    borderRadius: 50,
    padding: 8,
  },
  screen: {
    flex: 1,
    borderRadius: 42,
    backgroundColor: colors.paper,
    overflow: 'hidden',
    position: 'relative',
  },
  dynamicIsland: {
    position: 'absolute',
    top: 11,
    alignSelf: 'center',
    width: 110,
    height: 28,
    backgroundColor: '#000000',
    borderRadius: 14,
    zIndex: 9999,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingHorizontal: 10,
    gap: 8,
  },
  cameraLens: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#0D1B2A',
    borderWidth: 1,
    borderColor: '#1E293B',
  },
  sensorDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: '#1E1E24',
  },
  appViewport: {
    flex: 1,
    paddingTop: 36, // ruang di bawah dynamic island
    backgroundColor: colors.paper,
  },
  homeIndicatorWrap: {
    position: 'absolute',
    bottom: 6,
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 9999,
  },
  homeIndicator: {
    width: 130,
    height: 4.5,
    borderRadius: 3,
    backgroundColor: '#141413',
    opacity: 0.85,
  },
  studioFooter: {
    marginTop: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  footerText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#71717A',
  },
});
