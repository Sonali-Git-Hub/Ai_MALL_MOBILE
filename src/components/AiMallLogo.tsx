import React from 'react';
import { View, StyleSheet } from 'react-native';
import Svg, {
  Circle,
  Defs,
  Ellipse,
  LinearGradient,
  Path,
  RadialGradient,
  Stop,
} from 'react-native-svg';

interface AiMallLogoProps {
  size?: number;
}

/**
 * Metallic circular "A" emblem with a glowing cyan halo ring on top,
 * matching the AI Mall Assistant brand mark.
 */
export function AiMallLogo({ size = 86 }: AiMallLogoProps) {
  return (
    <View style={[styles.container, { width: size, height: size * 1.12 }]}>
      <Svg width={size} height={size * 1.12} viewBox="0 0 100 112" fill="none">
        <Defs>
          <RadialGradient id="haloGlow" cx="50%" cy="50%" r="50%">
            <Stop offset="0%" stopColor="#38BDF8" stopOpacity="0.65" />
            <Stop offset="65%" stopColor="#60A5FA" stopOpacity="0.22" />
            <Stop offset="100%" stopColor="#60A5FA" stopOpacity="0" />
          </RadialGradient>

          <LinearGradient id="haloMetal" x1="0%" y1="0%" x2="100%" y2="100%">
            <Stop offset="0%" stopColor="#E2E8F0" />
            <Stop offset="35%" stopColor="#64748B" />
            <Stop offset="65%" stopColor="#F8FAFC" />
            <Stop offset="100%" stopColor="#334155" />
          </LinearGradient>

          <LinearGradient id="ringOuter" x1="15%" y1="0%" x2="85%" y2="100%">
            <Stop offset="0%" stopColor="#F8FAFC" />
            <Stop offset="28%" stopColor="#94A3B8" />
            <Stop offset="55%" stopColor="#334155" />
            <Stop offset="80%" stopColor="#CBD5E1" />
            <Stop offset="100%" stopColor="#475569" />
          </LinearGradient>

          <LinearGradient id="ringInnerBg" x1="0%" y1="0%" x2="0%" y2="100%">
            <Stop offset="0%" stopColor="#E2E8F0" />
            <Stop offset="100%" stopColor="#F8FAFC" />
          </LinearGradient>

          <LinearGradient id="letterA" x1="20%" y1="0%" x2="80%" y2="100%">
            <Stop offset="0%" stopColor="#F1F5F9" />
            <Stop offset="45%" stopColor="#94A3B8" />
            <Stop offset="100%" stopColor="#334155" />
          </LinearGradient>
        </Defs>

        {/* Cyan halo glow */}
        <Ellipse cx="50" cy="20" rx="34" ry="15" fill="url(#haloGlow)" />

        {/* Glowing cyan ring underside */}
        <Ellipse
          cx="50"
          cy="19"
          rx="23"
          ry="7.5"
          stroke="#38BDF8"
          strokeWidth="4.5"
          fill="none"
        />

        {/* Metallic halo top rim */}
        <Ellipse
          cx="50"
          cy="16.5"
          rx="23"
          ry="7"
          stroke="url(#haloMetal)"
          strokeWidth="4.5"
          fill="none"
        />

        {/* Main outer metallic circle */}
        <Circle cx="50" cy="67" r="37" fill="url(#ringOuter)" />
        <Circle cx="50" cy="67" r="29" fill="url(#ringInnerBg)" />
        <Circle
          cx="50"
          cy="67"
          r="29"
          stroke="#94A3B8"
          strokeWidth="1.2"
          fill="none"
        />

        {/* Metallic "A" letterform */}
        <Path
          d="M50 45L32.5 85H41.5L45.2 76H54.8L58.5 85H67.5L50 45ZM47.4 69.2L50 62.2L52.6 69.2H47.4Z"
          fill="url(#letterA)"
          stroke="#475569"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});

