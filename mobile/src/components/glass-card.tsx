import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  Platform,
  StyleSheet,
  View,
  type LayoutChangeEvent,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';

import { Radii, Spacing, glow } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type GlassCardProps = {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  glowColor?: string;
  padded?: boolean;
  // When true, a light band with a fading tail travels around the card edge.
  spin?: boolean;
};

const RIM = 2;
const SPIN_MS = 5200;
const TAIL_SEGMENTS = 28;
// Share of the full circle covered by the tail.
const TAIL_SHARE = 0.5;

// Frosted card: outer layer carries the glow, a rim sits around the clipped inner surface.
export function GlassCard({ children, style, glowColor, padded = true, spin = false }: GlassCardProps) {
  const { colors, isDark } = useTheme();
  const [size, setSize] = useState({ w: 0, h: 0 });
  const rotation = useSharedValue(0);

  useEffect(() => {
    if (!spin) return;
    rotation.value = 0;
    rotation.value = withRepeat(withTiming(360, { duration: SPIN_MS, easing: Easing.linear }), -1, false);
    return () => cancelAnimation(rotation);
  }, [spin, rotation]);

  const spinStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotation.value}deg` }],
  }));

  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setSize({ w: width, h: height });
  };

  // The rotating layer is a square big enough to cover the card diagonal.
  const diag = Math.ceil(Math.sqrt(size.w * size.w + size.h * size.h)) + 8;
  const r = diag / 2;
  const showBand = spin && size.w > 0;

  // Each segment is a short stroked arc; opacity grows toward the head of the band.
  const segments = useMemo(() => {
    const circumference = Math.PI * r; // stroke circle has radius r * 0.5
    const segLen = (circumference * TAIL_SHARE) / TAIL_SEGMENTS;
    const list = [];
    for (let i = 0; i < TAIL_SEGMENTS; i++) {
      const t = (i + 1) / TAIL_SEGMENTS;
      list.push({
        key: i,
        length: segLen + 0.3,
        offset: -(segLen * i),
        opacity: Math.pow(t, 1.6),
        head: i === TAIL_SEGMENTS - 1,
      });
    }
    return { list, circumference };
  }, [r]);

  return (
    <View style={[styles.shadowLayer, glowColor ? glow(glowColor, 0.35, 24) : null, style]} onLayout={onLayout}>
      <View style={styles.rimClip}>
        <LinearGradient
          colors={['rgba(255,255,255,0.28)', 'rgba(255,255,255,0.04)', 'rgba(255,255,255,0.10)']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
        {showBand ? (
          <Animated.View
            pointerEvents="none"
            style={[
              {
                position: 'absolute',
                width: diag,
                height: diag,
                left: (size.w - diag) / 2,
                top: (size.h - diag) / 2,
              },
              spinStyle,
            ]}
          >
            <Svg width={diag} height={diag}>
              {segments.list.map((s) => (
                <Circle
                  key={s.key}
                  cx={r}
                  cy={r}
                  r={r * 0.5}
                  stroke={s.head ? '#E0FBFF' : colors.cyan}
                  strokeOpacity={s.opacity}
                  strokeWidth={r}
                  strokeDasharray={`${s.length} ${segments.circumference * 2 - s.length}`}
                  strokeDashoffset={s.offset}
                  fill="none"
                />
              ))}
            </Svg>
          </Animated.View>
        ) : null}

        <View style={[styles.clip, { margin: RIM }]}>
          <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.background }]} />
          <BlurView
            intensity={Platform.OS === 'ios' ? 18 : 40}
            tint={isDark ? 'dark' : 'light'}
            style={StyleSheet.absoluteFill}
          />
          <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.surface }]} />
          {glowColor ? (
            <LinearGradient
              colors={[`${glowColor}40`, `${glowColor}00`]}
              start={{ x: 0, y: 0 }}
              end={{ x: 0.8, y: 0.8 }}
              style={StyleSheet.absoluteFill}
              pointerEvents="none"
            />
          ) : null}
          <View style={padded ? styles.padded : undefined}>{children}</View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  shadowLayer: {
    borderRadius: Radii.xl,
  },
  rimClip: {
    borderRadius: Radii.xl,
    overflow: 'hidden',
  },
  clip: {
    borderRadius: Radii.xl - RIM,
    overflow: 'hidden',
  },
  padded: {
    padding: Spacing.lg,
  },
});