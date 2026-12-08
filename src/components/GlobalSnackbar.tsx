import { Feather } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import { Animated, Platform, Pressable, StyleSheet, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useCommuteStore } from '../store/useCommuteStore';

export function GlobalSnackbar() {
  const insets = useSafeAreaInsets();
  const snackbar = useCommuteStore((s) => s.snackbar);
  const hideSnackbar = useCommuteStore((s) => s.hideSnackbar);

  const [opacityAnim] = useState(() => new Animated.Value(0));
  const [translateYAnim] = useState(() => new Animated.Value(-16));

  useEffect(() => {
    if (snackbar.visible) {
      Animated.parallel([
        Animated.timing(opacityAnim, {
          toValue: 1,
          duration: 220,
          useNativeDriver: Platform.OS !== 'web',
        }),
        Animated.spring(translateYAnim, {
          toValue: 0,
          friction: 8,
          tension: 60,
          useNativeDriver: Platform.OS !== 'web',
        }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(opacityAnim, {
          toValue: 0,
          duration: 180,
          useNativeDriver: Platform.OS !== 'web',
        }),
        Animated.timing(translateYAnim, {
          toValue: -16,
          duration: 180,
          useNativeDriver: Platform.OS !== 'web',
        }),
      ]).start();
    }
  }, [snackbar.visible, opacityAnim, translateYAnim]);

  if (!snackbar.visible) {
    return null;
  }

  const isSuccess = snackbar.type === 'success';
  const isError = snackbar.type === 'error';
  const bgColor = isSuccess ? '#15803D' : isError ? '#DC2626' : '#1C1917';
  const iconName: keyof typeof Feather.glyphMap = isSuccess
    ? 'check-circle'
    : isError
      ? 'alert-circle'
      : 'info';

  return (
    <Animated.View
      pointerEvents={snackbar.visible ? 'auto' : 'none'}
      style={[
        styles.wrapper,
        {
          top: Math.max(insets.top + 8, 16),
          opacity: opacityAnim,
          transform: [{ translateY: translateYAnim }],
        },
      ]}
    >
      <Pressable
        onPress={hideSnackbar}
        style={[styles.container, { backgroundColor: bgColor }]}
        accessibilityRole="alert"
        accessibilityLiveRegion="polite"
      >
        <Feather name={iconName} size={18} color="#FFFFFF" style={styles.icon} />
        <Text style={styles.text} numberOfLines={2}>
          {snackbar.message}
        </Text>
        <Pressable onPress={hideSnackbar} hitSlop={10} style={styles.closeBtn}>
          <Feather name="x" size={16} color="rgba(255, 255, 255, 0.8)" />
        </Pressable>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    left: 16,
    right: 16,
    zIndex: 9999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 8,
    maxWidth: 400,
    width: '100%',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 6,
    gap: 8,
  },
  icon: {
    flexShrink: 0,
  },
  text: {
    flex: 1,
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
    lineHeight: 18,
  },
  closeBtn: {
    padding: 2,
    marginLeft: 4,
  },
});
