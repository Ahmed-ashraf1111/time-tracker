import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { GlassCard } from '@/components/glass-card';
import { LedDot } from '@/components/led-dot';
import { Skeleton } from '@/components/skeleton';
import { StatusBadge } from '@/components/status-badge';
import { useToast } from '@/components/toast';
import { MaxContentWidth, Spacing, Typography } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

// Temporary screen used to preview the design system on the phone.
export default function DesignPreview() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const [loading, setLoading] = useState(false);

  const fakeLoad = () => {
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      toast.show('Saved successfully', 'success');
    }, 1500);
  };

  return (
    <ScrollView
      contentContainerStyle={[
        styles.content,
        { paddingTop: insets.top + Spacing.xl, paddingBottom: insets.bottom + Spacing.huge },
      ]}
    >
      <Animated.View entering={FadeInDown.delay(0).springify()}>
        <View style={styles.eyebrow}>
          <LedDot color={colors.cyan} size={6} />
          <Text style={[Typography.label, { color: colors.cyan }]}>AURORA GLOW</Text>
        </View>
        <Text style={[Typography.title, { color: colors.text }]}>Design System</Text>
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(100).springify()}>
        <GlassCard glowColor={colors.primary} style={styles.card}>
          <Text style={[Typography.display, { color: colors.text }]}>02:14:09</Text>
          <Text style={[Typography.body, { color: colors.textSecondary }]}>Glass card with glow</Text>
          <View style={styles.row}>
            <StatusBadge status="pending" />
            <StatusBadge status="approved" />
            <StatusBadge status="corrected" />
          </View>
        </GlassCard>
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(200).springify()} style={styles.stack}>
        <Button title="Primary" loading={loading} onPress={fakeLoad} />
        <Button title="Ghost" variant="ghost" onPress={() => toast.show('Ghost pressed', 'info')} />
        <Button title="Danger" variant="danger" onPress={() => toast.show('Something failed', 'error')} />
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(300).springify()}>
        <GlassCard style={styles.card}>
          <Skeleton height={20} width="60%" />
          <Skeleton height={14} />
          <Skeleton height={14} width="80%" />
        </GlassCard>
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(400).springify()}>
        <GlassCard padded={false}>
          <EmptyState title="No shifts yet" message="Your upcoming shifts will show up here." />
        </GlassCard>
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(500).springify()}>
        <GlassCard padded={false}>
          <ErrorState onRetry={() => toast.show('Retrying...', 'info')} />
        </GlassCard>
      </Animated.View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: Spacing.lg,
    gap: Spacing.lg,
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
  },
  card: {
    gap: Spacing.md,
  },
  row: {
    flexDirection: 'row',
    gap: Spacing.sm,
    flexWrap: 'wrap',
  },
  stack: {
    gap: Spacing.md,
  },
  eyebrow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
});