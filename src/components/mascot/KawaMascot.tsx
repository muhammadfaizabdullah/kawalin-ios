import React, { useMemo } from 'react';
import {
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useCommuteStore } from '../../store/useCommuteStore';
import { colors, space } from '../../theme/tokens';
import { KAWA_VOICE_SCRIPTS } from './kawaAudioData';
import { KawaRiveBridge } from './KawaRiveBridge';
import type { KawaMascotProps } from './types';

const SIZE_MAP: Record<'sm' | 'md' | 'lg' | 'xl', number> = {
  sm: 72,
  md: 110,
  lg: 160,
  xl: 220,
};

/**
 * Komponen Maskot Kawa untuk Kawalin.
 * Suara dan animasi gerakan mulut dinonaktifkan sesuai preferensi default sistem.
 */
export function KawaMascot({
  expression,
  animated = true,
  size = 'md',
  showSpeechBubble = false,
  customText,
  onPress,
  style,
}: KawaMascotProps) {
  // Ambil setelan global maskot dari store (default aktif)
  const globalMascotEnabled = useCommuteStore((s) => s.mascotEnabled ?? true);

  // Hitung ukuran pixel numerik
  const pixelSize = useMemo(() => {
    if (typeof size === 'number') return size;
    return SIZE_MAP[size] ?? 110;
  }, [size]);

  if (!globalMascotEnabled) {
    return null;
  }

  const displayText = customText ?? KAWA_VOICE_SCRIPTS[expression];

  return (
    <View style={[styles.root, style]}>
      {/* Balon Percakapan Kawa (Speech Bubble) */}
      {showSpeechBubble && (
        <View style={styles.bubbleWrap}>
          <View style={styles.bubble}>
            <View style={styles.bubbleHead}>
              <View style={styles.kawaBadge}>
                <Text style={styles.kawaBadgeText}>KAWA</Text>
              </View>
            </View>

            <Text style={styles.bubbleText} numberOfLines={3}>
              {displayText}
            </Text>
          </View>
          {/* Ekor Balon Percakapan */}
          <View style={styles.bubbleTail} />
        </View>
      )}

      {/* Rive Bridge / Interactive Mascot */}
      <KawaRiveBridge
        expression={expression}
        viseme="REST"
        isSpeaking={false}
        animated={animated}
        size={pixelSize}
        onPress={onPress}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  bubbleWrap: {
    alignItems: 'center',
    marginBottom: 4,
    maxWidth: 260,
    width: '100%',
  },
  bubble: {
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
    borderRadius: 10,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
    gap: 4,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  bubbleHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.sm,
  },
  kawaBadge: {
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    backgroundColor: colors.brandTint,
    borderRadius: 3,
    borderWidth: 1,
    borderColor: colors.brandTintBorder,
  },
  kawaBadgeText: {
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 0.8,
    color: colors.brand,
  },
  speakerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    backgroundColor: colors.paper,
  },
  speakerText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.inkSecondary,
  },
  bubbleText: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '700',
    color: colors.ink,
  },
  bubbleTail: {
    width: 10,
    height: 8,
    borderLeftWidth: 5,
    borderRightWidth: 5,
    borderTopWidth: 8,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderTopColor: colors.borderStrong,
    marginTop: -1,
  },
});
