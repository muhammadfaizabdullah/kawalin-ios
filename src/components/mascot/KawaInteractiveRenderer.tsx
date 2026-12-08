import React, { useEffect, useState } from 'react';
import {
  Animated,
  Easing,
  Image,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import { KAWA_AVATAR_IMAGES } from './kawaAudioData';
import { KawaMouthOverlay } from './KawaMouthOverlay';
import type { KawaExpression, KawaViseme } from './types';

interface Props {
  expression: KawaExpression;
  viseme: KawaViseme;
  isSpeaking: boolean;
  animated?: boolean;
  size: number;
  onPress?: () => void;
}

export function KawaInteractiveRenderer({
  expression,
  viseme,
  isSpeaking,
  animated = true,
  size,
  onPress,
}: Props) {
  // Animasi Pernapasan (Breathing)
  const [breatheAnim] = useState(() => new Animated.Value(0));
  // Animasi Kedipan Mata (Blink)
  const [blinkAnim] = useState(() => new Animated.Value(1));
  // Animasi Gelombang Suara (Voice Wave)
  const [waveAnim1] = useState(() => new Animated.Value(0.3));
  const [waveAnim2] = useState(() => new Animated.Value(0.7));
  const [waveAnim3] = useState(() => new Animated.Value(0.4));

  // Siklus Breathing Halus
  useEffect(() => {
    if (!animated) return;

    const breatheLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(breatheAnim, {
          toValue: 1,
          duration: 1800,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(breatheAnim, {
          toValue: 0,
          duration: 1800,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ]),
    );

    breatheLoop.start();
    return () => breatheLoop.stop();
  }, [animated, breatheAnim]);

  // Siklus Kedipan Mata Alami (Blink Cycle setiap 3 - 4.5 detik)
  useEffect(() => {
    if (!animated) return;

    let timer: ReturnType<typeof setTimeout>;

    const triggerBlink = () => {
      Animated.sequence([
        Animated.timing(blinkAnim, {
          toValue: 0.15,
          duration: 85,
          useNativeDriver: true,
        }),
        Animated.timing(blinkAnim, {
          toValue: 1,
          duration: 120,
          useNativeDriver: true,
        }),
      ]).start();

      const nextDelay = 2800 + Math.random() * 2000;
      timer = setTimeout(triggerBlink, nextDelay);
    };

    timer = setTimeout(triggerBlink, 2500);
    return () => clearTimeout(timer);
  }, [animated, blinkAnim]);

  // Animasi Bar Gelombang Suara saat Berbicara
  useEffect(() => {
    if (!isSpeaking) return;

    const createWaveLoop = (val: Animated.Value, dur: number) =>
      Animated.loop(
        Animated.sequence([
          Animated.timing(val, { toValue: 1, duration: dur, useNativeDriver: true }),
          Animated.timing(val, { toValue: 0.2, duration: dur, useNativeDriver: true }),
        ]),
      );

    const w1 = createWaveLoop(waveAnim1, 240);
    const w2 = createWaveLoop(waveAnim2, 190);
    const w3 = createWaveLoop(waveAnim3, 270);

    w1.start();
    w2.start();
    w3.start();

    return () => {
      w1.stop();
      w2.stop();
      w3.stop();
    };
  }, [isSpeaking, waveAnim1, waveAnim2, waveAnim3]);

  // Interpolasi Breathing: translateY & scaleY
  const translateY = breatheAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -3],
  });

  const scaleY = breatheAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.02],
  });

  // Skala visual berdasarkan prop size (standar basis 120px)
  const mouthScale = size / 120;
  const avatarSource = KAWA_AVATAR_IMAGES[expression] ?? KAWA_AVATAR_IMAGES.happy;
  // Lebar proporsional 1.3x agar kolom pesan (speech bubble) tidak pernah terpotong
  const charWidth = Math.round(size * 1.3);

  return (
    <Pressable
      onPress={onPress}
      style={[styles.container, { width: charWidth, height: size }]}
      accessibilityRole="image"
      accessibilityLabel={`Maskot Kawa ekspresi ${expression}`}
    >
      <Animated.View
        style={[
          styles.characterWrap,
          {
            width: charWidth,
            height: size,
            transform: animated
              ? [{ translateY }, { scaleY }]
              : undefined,
          },
        ]}
      >
        {/* Gambar Karakter Kawa Sesuai Ekspresi (Background Transparan & Kolom Pesan Utuh) */}
        <Image
          source={avatarSource}
          style={[styles.avatarImage, { width: charWidth, height: size }]}
          resizeMode="contain"
        />

        {/* Lapisan Mulut Dinamis Berbasis Viseme (Lip-Sync Realtime) */}
        <KawaMouthOverlay
          expression={expression}
          viseme={viseme}
          isSpeaking={isSpeaking}
          scale={mouthScale}
        />
      </Animated.View>

      {/* Indikator Gelombang Suara Ceria saat Kawa Berbicara */}
      {isSpeaking && (
        <View style={[styles.soundWavePill, { top: 0, right: 0 }]}>
          <Animated.View style={[styles.soundWaveBar, { transform: [{ scaleY: waveAnim1 }] }]} />
          <Animated.View style={[styles.soundWaveBar, { transform: [{ scaleY: waveAnim2 }] }]} />
          <Animated.View style={[styles.soundWaveBar, { transform: [{ scaleY: waveAnim3 }] }]} />
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  characterWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  avatarImage: {
    borderRadius: 8,
  },
  soundWavePill: {
    position: 'absolute',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    backgroundColor: 'rgba(200, 30, 30, 0.92)',
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 10,
    zIndex: 20,
    borderWidth: 1,
    borderColor: '#FFFFFF',
  },
  soundWaveBar: {
    width: 2.5,
    height: 12,
    backgroundColor: '#FFFFFF',
    borderRadius: 1.5,
  },
});
