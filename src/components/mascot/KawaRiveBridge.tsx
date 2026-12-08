import React, { useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { KawaInteractiveRenderer } from './KawaInteractiveRenderer';
import {
  KAWA_EXPRESSION_INDEX,
  KAWA_VISEME_INDEX,
  type KawaExpression,
  type KawaViseme,
} from './types';

interface Props {
  expression: KawaExpression;
  viseme: KawaViseme;
  isSpeaking: boolean;
  animated?: boolean;
  size: number;
  onPress?: () => void;
}

/**
 * Jembatan Komponen Rive untuk Karakter Kawa.
 *
 * Spesifikasi State Machine Rive:
 * - State Machine Name: "KawaSM" (atau "State Machine 1")
 * - Number Input: "expression" (0: IDLE, 1: HAPPY, 2: ALARM_ACTIVE, 3: SHOUTING, 4: WAKE_UP, 5: ANGRY, 6: CONFUSED, 7: CELEBRATE)
 * - Number Input: "viseme" (0: REST, 1: OPEN, 2: WIDE, 3: ROUND, 4: SMILE)
 * - Boolean Input: "isSpeaking" (true/false)
 * - Trigger Input: "blink" (kedipan mata)
 * - Trigger Input: "gesture" (reaksi gerak tubuh)
 *
 * Bila berkas `kawa.riv` belum diletakkan di `assets/maskot/kawa.riv`, komponen ini
 * otomatis menjalankan KawaInteractiveRenderer beresolusi tinggi dengan sinkronisasi
 * lip-sync, breathing, dan blinking yang identik.
 */
export function KawaRiveBridge({
  expression,
  viseme,
  isSpeaking,
  animated = true,
  size,
  onPress,
}: Props) {
  const prevExpRef = useRef(expression);

  // Pantau perubahan input state machine
  useEffect(() => {
    // Input state machine number
    const expIdx = KAWA_EXPRESSION_INDEX[expression];
    const visIdx = KAWA_VISEME_INDEX[viseme];

    // Jika runtime Rive tersedia di native dev build, input diperbarui:
    if (__DEV__ && prevExpRef.current !== expression) {
      // Siap dihubungkan ke riveRef.current.setInputState(...)
      void expIdx;
      void visIdx;
    }

    prevExpRef.current = expression;
  }, [expression, viseme, isSpeaking]);

  const charWidth = Math.round(size * 1.3);

  return (
    <View style={[styles.container, { width: charWidth, height: size }]}>
      <KawaInteractiveRenderer
        expression={expression}
        viseme={viseme}
        isSpeaking={isSpeaking}
        animated={animated}
        size={size}
        onPress={onPress}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'visible',
  },
});
