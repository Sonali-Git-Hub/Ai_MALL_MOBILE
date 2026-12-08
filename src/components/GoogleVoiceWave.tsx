import React from 'react';
import { Animated, StyleSheet, View } from 'react-native';

interface GoogleVoiceWaveProps {
  level: Animated.Value;
}

const BAR_CONFIG = [
  { color: '#4285F4', minH: 6, maxH: 18, inputLow: 0.05, inputHigh: 0.7 },
  { color: '#EA4335', minH: 8, maxH: 23, inputLow: 0.0, inputHigh: 0.6 },
  { color: '#FBBC05', minH: 7, maxH: 21, inputLow: 0.1, inputHigh: 0.85 },
  { color: '#34A853', minH: 6, maxH: 17, inputLow: 0.05, inputHigh: 0.75 },
];

/**
 * Google-style 4-bar voice equalizer animated by live microphone input level.
 */
export function GoogleVoiceWave({ level }: GoogleVoiceWaveProps) {
  return (
    <View style={styles.row} accessibilityLabel="Listening to voice">
      {BAR_CONFIG.map((bar, idx) => {
        const height = level.interpolate({
          inputRange: [0, bar.inputLow, bar.inputHigh, 1],
          outputRange: [bar.minH, bar.minH + 2, bar.maxH, bar.maxH],
          extrapolate: 'clamp',
        });
        return (
          <Animated.View
            key={idx}
            style={[
              styles.bar,
              {
                backgroundColor: bar.color,
                height,
              },
            ]}
          />
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2.5,
    height: 24,
    width: 24,
  },
  bar: {
    width: 3.5,
    borderRadius: 2,
  },
});

