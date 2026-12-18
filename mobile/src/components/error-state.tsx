import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';

import { Button } from '@/components/button';
import { Spacing, Typography } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type ErrorStateProps = {
  title?: string;
  message?: string;
  onRetry?: () => void;
};

// Shown when a request fails: the icon pulses with an expanding ring, with an optional retry button.
export function ErrorState({
  title = 'Something went wrong',
  message = 'Please check your connection and try again.',
  onRetry,
}: ErrorStateProps) {
  const { colors } = useTheme();
  const pulse = useSharedValue(0);

  useEffect(() => {
    pulse.value = withRepeat(withTiming(1, { duration: 1800, easing: Easing.out(Easing.quad) }), -1, false);
  }, [pulse]);

  const ringStyle = useAnimatedStyle(() => ({
    opacity: 0.55 * (1 - pulse.value),
    transform: [{ scale: 1 + pulse.value * 0.5 }],
  }));

  const iconStyle = useAnimatedStyle(() => ({
    transform: [{ scale: 1 + Math.sin(pulse.value * Math.PI) * 0.05 }],
  }));

  return (
    <View style={styles.container}>
      <View style={styles.iconBox}>
        <Animated.View
          pointerEvents="none"
          style={[styles.ring, { borderColor: colors.danger }, ringStyle]}
        />
        <Animated.View style={iconStyle}>
          <Svg width={96} height={96} viewBox="0 0 96 96">
            <Circle cx={48} cy={48} r={40} fill={colors.dangerSoft} stroke={colors.danger} strokeWidth={2} />
            <Path d="M48 28 L48 52" stroke={colors.danger} strokeWidth={4} strokeLinecap="round" />
            <Circle cx={48} cy={64} r={3} fill={colors.danger} />
          </Svg>
        </Animated.View>
      </View>
      <Text style={[Typography.heading, { color: colors.text }]}>{title}</Text>
      <Text style={[Typography.body, styles.message, { color: colors.textSecondary }]}>{message}</Text>
      {onRetry ? <Button title="Try again" variant="ghost" onPress={onRetry} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    gap: Spacing.md,
    paddingVertical: Spacing.xxl,
    paddingHorizontal: Spacing.xl,
  },
  iconBox: {
    width: 96,
    height: 96,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ring: {
    position: 'absolute',
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 2,
  },
  message: {
    textAlign: 'center',
  },
});