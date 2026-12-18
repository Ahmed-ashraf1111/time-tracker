import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { Gradients, Motion, Typography, glow } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type ClockButtonProps = {
  // True when the user is clocked in, so the button closes the shift.
  active: boolean;
  loading?: boolean;
  disabled?: boolean;
  onPress: () => void;
};

const SIZE = 196;
const RING = SIZE + 56;
const WAVE_SIZE = SIZE + 74;
const WAVE_COUNT = 3;
const WAVE_MS = 1800;

// One expanding ring of the loading wave. Rings start one after another.
function Wave({ index, color }: { index: number; color: string }) {
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = withDelay(
      index * (WAVE_MS / WAVE_COUNT),
      withRepeat(withTiming(1, { duration: WAVE_MS, easing: Easing.out(Easing.cubic) }), -1, false)
    );
    return () => cancelAnimation(progress);
  }, [index, progress]);

  const style = useAnimatedStyle(() => ({
    opacity: 0.9 * (1 - progress.value),
    transform: [{ scale: 0.55 + progress.value * 0.6 }],
  }));

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.wave,
        { borderColor: color, width: WAVE_SIZE, height: WAVE_SIZE, borderRadius: WAVE_SIZE / 2 },
        style,
      ]}
    />
  );
}

// Glowing core in the middle of the button that breathes while loading.
function Core() {
  const beat = useSharedValue(0);

  useEffect(() => {
    beat.value = withRepeat(withTiming(1, { duration: 700, easing: Easing.inOut(Easing.quad) }), -1, true);
    return () => cancelAnimation(beat);
  }, [beat]);

  const style = useAnimatedStyle(() => ({
    opacity: 0.7 + beat.value * 0.3,
    transform: [{ scale: 0.8 + beat.value * 0.5 }],
  }));

  return <Animated.View style={[styles.core, glow('#FFFFFF', 0.9, 18), style]} />;
}

// Large round clock in/out button: green while idle, red while clocked in, with a pulsing ring.
export function ClockButton({ active, loading = false, disabled = false, onPress }: ClockButtonProps) {
  const { colors } = useTheme();
  const scale = useSharedValue(1);
  const pulse = useSharedValue(0);
  const breathe = useSharedValue(0);

  useEffect(() => {
    cancelAnimation(pulse);
    pulse.value = 0;
    pulse.value = withRepeat(
      withTiming(1, { duration: active ? 2200 : 1700, easing: Easing.out(Easing.quad) }),
      -1,
      false
    );
    return () => cancelAnimation(pulse);
  }, [active, pulse]);

  useEffect(() => {
    cancelAnimation(breathe);
    if (loading) {
      breathe.value = withRepeat(
        withTiming(1, { duration: 900, easing: Easing.inOut(Easing.quad) }),
        -1,
        true
      );
    } else {
      breathe.value = withTiming(0, { duration: Motion.fast });
    }
    return () => cancelAnimation(breathe);
  }, [loading, breathe]);

  const buttonStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value * (1 - breathe.value * 0.05) }],
  }));
  const ringStyle = useAnimatedStyle(() => ({
    opacity: loading ? 0 : 0.55 * (1 - pulse.value),
    transform: [{ scale: 0.9 + pulse.value * 0.35 }],
  }));

  const tone = active ? colors.danger : colors.success;
  const gradient = active ? Gradients.clockOut : Gradients.clockIn;
  const blocked = loading || disabled;

  const waves = [];
  if (loading) {
    for (let i = 0; i < WAVE_COUNT; i++) {
      waves.push(<Wave key={i} index={i} color={tone} />);
    }
  }

  return (
    <View style={styles.wrap}>
      <Animated.View
        pointerEvents="none"
        style={[styles.ring, { borderColor: tone, width: RING, height: RING, borderRadius: RING / 2 }, ringStyle]}
      />
      {waves}
      <Animated.View style={[{ borderRadius: SIZE / 2 }, glow(tone, 0.6, 30), buttonStyle]}>
        <Pressable
          disabled={blocked}
          onPressIn={() => {
            scale.value = withSpring(0.94, Motion.press);
          }}
          onPressOut={() => {
            scale.value = withSequence(withSpring(1.03, Motion.press), withSpring(1, Motion.spring));
          }}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            onPress();
          }}
          style={{ width: SIZE, height: SIZE, borderRadius: SIZE / 2, overflow: 'hidden' }}
        >
          <LinearGradient
            colors={gradient}
            start={{ x: 0.1, y: 0 }}
            end={{ x: 0.9, y: 1 }}
            style={[styles.face, { opacity: disabled && !loading ? 0.5 : 1 }]}
          >
            {/* Soft light from the top left corner, no hard edge. */}
            <LinearGradient
              colors={['rgba(255,255,255,0.28)', 'rgba(255,255,255,0)']}
              start={{ x: 0.2, y: 0 }}
              end={{ x: 0.7, y: 0.75 }}
              style={StyleSheet.absoluteFill}
              pointerEvents="none"
            />
            {loading ? (
              <Core />
            ) : (
              <>
                <Text style={[Typography.heading, styles.label]}>{active ? 'Clock out' : 'Clock in'}</Text>
                <Text style={[Typography.caption, styles.hint]}>{active ? 'Tap to finish' : 'Tap to start'}</Text>
              </>
            )}
          </LinearGradient>
        </Pressable>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    width: RING,
    height: RING,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
  },
  ring: {
    position: 'absolute',
    borderWidth: 2,
  },
  wave: {
    position: 'absolute',
    borderWidth: 3,
  },
  face: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  core: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#FFFFFF',
  },
  label: {
    color: '#FFFFFF',
  },
  hint: {
    color: 'rgba(255,255,255,0.78)',
  },
});