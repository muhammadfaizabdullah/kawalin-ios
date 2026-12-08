import React from 'react';
import { StyleSheet, Switch, type SwitchProps } from 'react-native';
import { colors } from '../theme/tokens';

/**
 * Toggle Switch bernuansa Swiss Transit dengan warna aksen Merah Brand (#C81E1E)
 * dan bulatan thumb Putih Bersih (#FFFFFF).
 *
 * Mencegah bug react-native-web yang secara bawaan mewarnai thumb aktif menjadi hijau toska (#009688).
 */
export function ToggleSwitch({ style, trackColor, thumbColor, ...rest }: SwitchProps) {
  return (
    <Switch
      trackColor={{
        true: colors.brand,
        false: colors.borderStrong,
        ...trackColor,
      }}
      thumbColor={thumbColor ?? '#FFFFFF'}
      // @ts-expect-error react-native-web activeThumbColor prop to prevent default green
      activeThumbColor="#FFFFFF"
      style={[styles.switch, style]}
      {...rest}
    />
  );
}

const styles = StyleSheet.create({
  switch: {
    // Pada web memastikan cursor pointer
    cursor: 'pointer',
  } as any,
});
