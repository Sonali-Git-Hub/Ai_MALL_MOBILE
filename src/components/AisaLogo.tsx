import React from 'react';
import { Image, StyleSheet, View } from 'react-native';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const AISA_OFFICIAL_LOGO = require('../../assets/aisa-logo.png');

interface AisaLogoProps {
  size?: number;
}

/**
 * Official AISA™ glowing brain emblem with centered "A" badge.
 */
export function AisaLogo({ size = 86 }: AisaLogoProps) {
  return (
    <View style={[styles.container, { width: size, height: size }]}>
      <Image
        source={AISA_OFFICIAL_LOGO}
        style={{ width: size, height: size }}
        resizeMode="contain"
        accessibilityLabel="AISA official logo"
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

