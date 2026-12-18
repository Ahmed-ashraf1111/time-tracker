import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';

import { Gradients, Motion, Radii, Spacing, Typography, glow } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Variant = 'primary' | 'ghost' | 'danger';

type ButtonProps = {
  title: string;
  onPress?: () => void;
  variant?: Variant;
  loading?: boolean;
  disabled?: boolean;
  icon?: ReactNode;
  style?: StyleProp<ViewStyle>;
};

export function Button({
  title,
  onPress,
  variant = 'primary',
  loading = false,
  disabled = false,
  icon,
  style,
}: ButtonProps) {
  const { colors } = useTheme();
  const scale = useSharedValue(1);
  const inactive = disabled || loading;

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePressIn = () => {
    scale.value = withSpring(0.96, Motion.press);
  };

  const handlePressOut = () => {
    scale.value = withSpring(1, Motion.press);
  };

  const handlePress = () => {
    if (inactive) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onPress?.();
  };

  const gradient = variant === 'danger' ? Gradients.clockOut : Gradients.primary;
  const glowColor = variant === 'danger' ? colors.danger : colors.primary;
  const isGhost = variant === 'ghost';
  const textColor = isGhost ? colors.text : '#FFFFFF';

  return (
    <Animated.View
      style={[
        styles.shadowLayer,
        isGhost ? null : glow(glowColor, 0.75, 22),
        inactive ? styles.inactive : null,
        animatedStyle,
        style,
      ]}
    >
      <Pressable
        onPress={handlePress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        disabled={inactive}
        style={[
          styles.base,
          isGhost
            ? { borderColor: colors.borderStrong, borderWidth: 1, backgroundColor: colors.surface }
            : null,
        ]}
      >
        {!isGhost ? (
          <LinearGradient
            colors={gradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
        ) : null}
        {!isGhost ? <View style={styles.shine} pointerEvents="none" /> : null}
        <View style={styles.content}>
          {loading ? <ActivityIndicator color={textColor} /> : icon}
          <Text style={[Typography.bodyStrong, { color: textColor }]}>{title}</Text>
        </View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  shadowLayer: {
    borderRadius: Radii.lg,
  },
  base: {
    height: 52,
    borderRadius: Radii.lg,
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
  },
  shine: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.45)',
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.xl,
  },
  inactive: {
    opacity: 0.55,
  },
});