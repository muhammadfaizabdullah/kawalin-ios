import { Feather } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import { Animated, PanResponder, StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';

interface Props {
  label: string;
  onComplete: () => void;
  /** Warna latar layar (dipakai untuk ikon di dalam knob). */
  tint: string;
}

const KNOB = 64;
const PADDING = 6;
const COMPLETE_RATIO = 0.85;

/**
 * Slide-to-Stop: alarm hanya mati jika knob digeser hampir penuh,
 * mencegah alarm mati tak sengaja karena tersentuh di saku.
 */
export function SlideToStop({ label, onComplete, tint }: Props) {
  const [x] = useState(() => new Animated.Value(0));
  const [maxDistance, setMaxDistance] = useState(0);
  const [done, setDone] = useState(false);

  const onLayout = (e: LayoutChangeEvent) => {
    const calculated = Math.max(0, e.nativeEvent.layout.width - KNOB - PADDING * 2);
    setMaxDistance(calculated);
  };

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 4,
        onPanResponderTerminationRequest: () => false,
        onPanResponderMove: (_, g) => {
          x.setValue(Math.min(Math.max(0, g.dx), maxDistance));
        },
        onPanResponderRelease: (_, g) => {
          if (maxDistance > 0 && g.dx >= maxDistance * COMPLETE_RATIO) {
            setDone(true);
            Animated.timing(x, { toValue: maxDistance, duration: 120, useNativeDriver: true }).start(() => onComplete());
          } else {
            Animated.spring(x, { toValue: 0, useNativeDriver: true, bounciness: 6 }).start();
          }
        },
        onPanResponderTerminate: () => {
          Animated.spring(x, { toValue: 0, useNativeDriver: true }).start();
        },
      }),
    [x, maxDistance, onComplete],
  );

  const labelOpacity = useMemo(
    () => x.interpolate({ inputRange: [0, 120], outputRange: [1, 0], extrapolate: 'clamp' }),
    [x],
  );

  return (
    <View
      style={styles.track}
      onLayout={onLayout}
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={label}
      accessibilityActions={[{ name: 'activate', label }]}
      onAccessibilityAction={(e) => {
        if (e.nativeEvent.actionName === 'activate' && !done) {
          setDone(true);
          onComplete();
        }
      }}
    >
      <Animated.View style={[styles.labelWrap, { opacity: labelOpacity }]} pointerEvents="none">
        <Text style={styles.label}>{done ? 'Alarm dimatikan' : label}</Text>
        <Feather name="chevrons-right" size={22} color="rgba(255,255,255,0.7)" />
      </Animated.View>
      <Animated.View style={[styles.knob, { transform: [{ translateX: x }] }]} {...panResponder.panHandlers}>
        <Feather name={done ? 'check' : 'bell-off'} size={26} color={tint} />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    height: KNOB + PADDING * 2,
    borderRadius: (KNOB + PADDING * 2) / 2,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.55)',
    justifyContent: 'center',
    padding: PADDING,
  },
  labelWrap: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingLeft: KNOB,
  },
  label: { color: '#FFFFFF', fontSize: 17, fontWeight: '800', letterSpacing: 0.2 },
  knob: {
    width: KNOB,
    height: KNOB,
    borderRadius: KNOB / 2,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
