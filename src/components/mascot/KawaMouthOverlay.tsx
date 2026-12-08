import type { KawaExpression, KawaViseme } from './types';

interface Props {
  expression?: KawaExpression;
  viseme: KawaViseme;
  isSpeaking: boolean;
  scale?: number;
}

export function KawaMouthOverlay(_props: Props) {
  // Animasi gerakan mulut dinonaktifkan sesuai preferensi sistem
  return null;
}
