import type { TextStyle } from 'react-native';
import type { TransitMode } from '../types/transit';

/**
 * Swiss Transit Wayfinding palette.
 * Warna aksen HANYA untuk badge moda & aksi utama. Tidak ada gradien, tidak ada shadow.
 */
export const colors = {
  paper: '#F6F6F4',
  surface: '#FFFFFF',
  border: '#E2E2DF',
  borderStrong: '#C9C9C4',
  ink: '#141413',
  inkSecondary: '#686863',
  inkMuted: '#9A9A94',
  onInk: '#FFFFFF',
  active: '#16A34A',
  danger: '#DC2626',
  brand: '#C81E1E',
  brandAction: '#DC2626',
  brandTint: '#FEF2F2',
  brandTintBorder: '#FECACA',
} as const;

export const modeColors: Record<TransitMode, string> = {
  KRL: '#E1251B',
  MRT: '#005596',
  LRT: '#F37021',
  TJ: '#0099D8',
};

export const modeLabels: Record<TransitMode, string> = {
  KRL: 'KRL',
  MRT: 'MRT',
  LRT: 'LRT',
  TJ: 'TJ',
};

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;

export const radius = { sm: 4, md: 8, lg: 12 } as const;

/** Angka tabular agar digit tidak "melompat" saat nilai berubah real-time. */
export const tabular: TextStyle = { fontVariant: ['tabular-nums'] };

export const type = {
  display: { fontSize: 64, lineHeight: 68, fontWeight: '800', letterSpacing: -2.5, color: colors.ink, ...tabular },
  title: { fontSize: 24, lineHeight: 28, fontWeight: '800', letterSpacing: -0.6, color: colors.ink },
  heading: { fontSize: 17, lineHeight: 22, fontWeight: '700', letterSpacing: -0.2, color: colors.ink },
  body: { fontSize: 15, lineHeight: 20, fontWeight: '500', color: colors.ink },
  caption: { fontSize: 13, lineHeight: 17, fontWeight: '500', color: colors.inkSecondary },
  label: {
    fontSize: 11,
    lineHeight: 14,
    fontWeight: '700',
    letterSpacing: 1.1,
    textTransform: 'uppercase',
    color: colors.inkSecondary,
  },
} satisfies Record<string, TextStyle>;
