import React from 'react';
import { Image, StyleSheet, View } from 'react-native';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const AIMALL_OFFICIAL_LOGO = require('../../assets/aimall-logo.png');

interface AiMallLogoProps {
  size?: number;
}

/**
 * Official AI Mall™ 3D metallic "A" emblem with glowing blue halo,
 * sourced from AIMALL/public/logo/Logo.png.
 */
export function AiMallLogo({ size = 86 }: AiMallLogoProps) {
  return (
    <View style={[styles.container, { width: size, height: size * 1.12 }]}>
      <Image
        source={AIMALL_OFFICIAL_LOGO}
        style={{ width: size, height: size * 1.12 }}
        resizeMode="contain"
        accessibilityLabel="AI Mall official logo"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
