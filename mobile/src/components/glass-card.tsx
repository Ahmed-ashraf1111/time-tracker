import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { Platform, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { Radii, Spacing, glow } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type GlassCardProps = {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  glowColor?: string;
  padded?: boolean;
};

// Frosted card: outer layer carries the glow, a gradient rim sits around the clipped inner surface.
export function GlassCard({ children, style, glowColor, padded = true }: GlassCardProps) {
  const { colors, isDark } = useTheme();

  return (
    <View style={[styles.shadowLayer, glowColor ? glow(glowColor, 0.45, 26) : null, style]}>
      <LinearGradient
        colors={['rgba(255,255,255,0.32)', 'rgba(255,255,255,0.04)', 'rgba(255,255,255,0.12)']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.rim}
      >
        <View style={styles.clip}>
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
      </LinearGradient>
    </View>
  );
}

const styles = StyleSheet.create({
  shadowLayer: {
    borderRadius: Radii.xl,
  },
  rim: {
    borderRadius: Radii.xl,
    padding: 1,
  },
  clip: {
    borderRadius: Radii.xl - 1,
    overflow: 'hidden',
  },
  padded: {
    padding: Spacing.lg,
  },
});