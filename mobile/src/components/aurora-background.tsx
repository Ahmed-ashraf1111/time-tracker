import { LinearGradient } from 'expo-linear-gradient';
import { useEffect } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Defs, RadialGradient, Stop } from 'react-native-svg';

import { useTheme } from '@/hooks/use-theme';

type BlobProps = {
  id: string;
  color: string;
  size: number;
  top: number;
  left: number;
  dx: number;
  dy: number;
  duration: number;
  peak: number;
};

// Soft glowing light: a radial gradient that fades to transparent, drifting slowly.
function Blob({ id, color, size, top, left, dx, dy, duration, peak }: BlobProps) {
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = withRepeat(
      withSequence(
        withTiming(1, { duration, easing: Easing.inOut(Easing.sin) }),
        withTiming(0, { duration, easing: Easing.inOut(Easing.sin) })
      ),
      -1,
      false
    );
  }, [progress, duration]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: progress.value * dx },
      { translateY: progress.value * dy },
      { scale: 1 + progress.value * 0.2 },
    ],
  }));

  return (
    <Animated.View
      pointerEvents="none"
      style={[{ position: 'absolute', top, left, width: size, height: size }, animatedStyle]}
    >
      <Svg width={size} height={size}>
        <Defs>
          <RadialGradient id={id} cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor={color} stopOpacity={peak} />
            <Stop offset="0.5" stopColor={color} stopOpacity={peak * 0.4} />
            <Stop offset="1" stopColor={color} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Circle cx={size / 2} cy={size / 2} r={size / 2} fill={`url(#${id})`} />
      </Svg>
    </Animated.View>
  );
}

export function AuroraBackground() {
  const { colors, isDark } = useTheme();
  const { width, height } = useWindowDimensions();
  const peak = isDark ? 0.32 : 0.35;

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <LinearGradient
        colors={[colors.background, colors.backgroundAlt, colors.background]}
        style={StyleSheet.absoluteFill}
      />
      <Blob
        id="auroraA"
        color={colors.auroraA}
        size={width * 1.1}
        top={-width * 0.6}
        left={-width * 0.5}
        dx={70}
        dy={50}
        duration={7000}
        peak={peak}
      />
      <Blob
        id="auroraB"
        color={colors.auroraB}
        size={width * 1.4}
        top={height * 0.25}
        left={width * 0.0}
        dx={-60}
        dy={70}
        duration={9000}
        peak={peak}
      />
      <Blob
        id="auroraC"
        color={colors.auroraC}
        size={width * 0.95}
        top={height * 0.65}
        left={-width * 0.45}
        dx={80}
        dy={-60}
        duration={8000}
        peak={peak * 0.85}
      />
      <Blob
        id="auroraD"
        color={colors.cyan}
        size={width * 0.9}
        top={height * 0.05}
        left={width * 0.45}
        dx={-40}
        dy={50}
        duration={11000}
        peak={peak * 0.45}
      />
    </View>
  );
}