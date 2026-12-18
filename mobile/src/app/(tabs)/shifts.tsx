import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { GlassCard } from '@/components/glass-card';
import { LedDot } from '@/components/led-dot';
import { Skeleton } from '@/components/skeleton';
import { MaxContentWidth, Motion, Radii, Spacing, Typography } from '@/constants/theme';
import { useShifts } from '@/hooks/use-shifts';
import { useTheme } from '@/hooks/use-theme';

const DAY_MS = 86400000;

function formatTime(ms: number) {
  return new Date(ms).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function formatDay(ms: number) {
  return new Date(ms).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' });
}

function formatDuration(startMs: number, endMs: number) {
  const m = Math.max(0, Math.round((endMs - startMs) / 60000));
  const h = Math.floor(m / 60);
  if (h === 0) return m + 'm';
  return m % 60 === 0 ? h + 'h' : h + 'h ' + (m % 60) + 'm';
}

function startOfDay(ms: number) {
  const d = new Date(ms);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

// Returns TODAY / TOMORROW or null for later days.
function relativeDay(startMs: number, nowMs: number) {
  const diff = Math.round((startOfDay(startMs) - startOfDay(nowMs)) / DAY_MS);
  if (diff === 0) return 'TODAY';
  if (diff === 1) return 'TOMORROW';
  return null;
}

function formatCountdown(ms: number) {
  const total = Math.max(1, Math.ceil(ms / 60000));
  const d = Math.floor(total / 1440);
  const h = Math.floor((total % 1440) / 60);
  const m = total % 60;
  if (d > 0) return h === 0 ? d + (d === 1 ? ' day' : ' days') : d + 'd ' + h + 'h';
  if (h > 0) return h + 'h ' + m + 'm';
  return m + 'm';
}

export default function ShiftsScreen() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { shifts, loading, refreshing, error, refresh, reload } = useShifts();
  const [now, setNow] = useState(Date.now());

  // Tick every 30 seconds so countdowns and badges stay fresh.
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(id);
  }, []);

  const visible = shifts.filter((s) => new Date(s.planned_end).getTime() > now);
  const nextIndex = visible.findIndex((s) => new Date(s.planned_start).getTime() > now);
  const totalMs = visible.reduce(
    (sum, s) => sum + (new Date(s.planned_end).getTime() - new Date(s.planned_start).getTime()),
    0
  );

  return (
    <ScrollView
      style={styles.flex}
      contentContainerStyle={{
        paddingTop: insets.top + Spacing.lg,
        paddingBottom: insets.bottom + 90,
        paddingHorizontal: Spacing.lg,
      }}
      showsVerticalScrollIndicator={false}
      contentInset={{ top: insets.top > 0 ? 24 : 0 }}
      contentOffset={{ x: 0, y: insets.top > 0 ? -24 : 0 }}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={refresh}
          tintColor={colors.cyan}
          colors={[colors.cyan]}
        />
      }
    >
      <View style={styles.content}>
        <View style={styles.header}>
          <Text style={[Typography.title, { color: colors.text }]}>Shifts</Text>
          <Text style={[Typography.body, { color: colors.textSecondary }]}>Your upcoming schedule</Text>
        </View>

        {loading ? (
          <View style={styles.list}>
            <Skeleton height={76} radius={Radii.lg} />
            <Skeleton height={130} radius={Radii.lg} />
            <Skeleton height={130} radius={Radii.lg} />
          </View>
        ) : error && shifts.length === 0 ? (
          <ErrorState message={error} onRetry={reload} />
        ) : visible.length === 0 ? (
          <EmptyState title="No upcoming shifts" message="When a manager plans a shift for you, it will show up here." />
        ) : (
          <View style={styles.list}>
            <Animated.View entering={FadeInDown.duration(Motion.normal)}>
              <GlassCard>
                <View style={styles.summaryRow}>
                  <View style={styles.summaryCol}>
                    <Text style={[Typography.title, { color: colors.cyan }]}>{visible.length}</Text>
                    <Text style={[Typography.label, { color: colors.textMuted }]}>UPCOMING SHIFTS</Text>
                  </View>
                  <View style={[styles.divider, { backgroundColor: colors.border }]} />
                  <View style={styles.summaryCol}>
                    <Text style={[Typography.title, { color: colors.violet }]}>{formatDuration(0, totalMs)}</Text>
                    <Text style={[Typography.label, { color: colors.textMuted }]}>TOTAL PLANNED</Text>
                  </View>
                </View>
              </GlassCard>
            </Animated.View>

            {visible.map((s, i) => {
              const start = new Date(s.planned_start).getTime();
              const end = new Date(s.planned_end).getTime();
              const isNow = start <= now && now < end;
              const isNext = !isNow && i === nextIndex;
              const glow = isNow ? colors.success : isNext ? colors.cyan : undefined;
              const rel = isNow ? 'TODAY' : relativeDay(start, now);
              return (
                <Animated.View
                  key={s.id}
                  entering={FadeInDown.delay((i + 1) * 70).duration(Motion.normal)}
                >
                  <GlassCard glowColor={glow}>
                    <View style={styles.topRow}>
                      <View style={styles.day}>
                        {rel ? (
                          <Text style={[Typography.label, { color: isNow ? colors.success : colors.cyan }]}>{rel}</Text>
                        ) : null}
                        <Text style={[Typography.heading, { color: colors.text }]}>{formatDay(start)}</Text>
                      </View>
                      {isNow ? (
                        <View style={[styles.badge, { backgroundColor: colors.successSoft }]}>
                          <Text style={[Typography.label, { color: colors.success }]}>NOW</Text>
                        </View>
                      ) : isNext ? (
                        <View style={[styles.badge, { backgroundColor: colors.primarySoft }]}>
                          <Text style={[Typography.label, { color: colors.cyan }]}>NEXT</Text>
                        </View>
                      ) : null}
                    </View>
                    <View style={styles.infoRow}>
                      <Ionicons name="time-outline" size={18} color={colors.cyan} />
                      <Text style={[Typography.bodyStrong, { color: colors.text }]}>
                        {formatTime(start)} - {formatTime(end)}
                      </Text>
                      <Text style={[Typography.body, { color: colors.textSecondary }]}>
                        ({formatDuration(start, end)})
                      </Text>
                    </View>
                    <View style={styles.infoRow}>
                      <Ionicons name="location-outline" size={18} color={colors.cyan} />
                      <Text style={[Typography.body, { color: colors.textSecondary }]}>
                        {s.location ?? 'No location'}
                      </Text>
                    </View>
                    {isNow || isNext ? (
                      <View style={[styles.countRow, { borderTopColor: colors.border }]}>
                        {isNow ? <LedDot color={colors.success} size={6} /> : null}
                        <Text style={[Typography.bodyStrong, { color: isNow ? colors.success : colors.cyan }]}>
                          {isNow ? 'Ends in ' : 'Starts in '}
                          {formatCountdown(isNow ? end - now : start - now)}
                        </Text>
                      </View>
                    ) : null}
                  </GlassCard>
                </Animated.View>
              );
            })}
          </View>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center' },
  header: { marginBottom: Spacing.xl },
  list: { gap: Spacing.lg },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  day: { flex: 1, gap: Spacing.xxs },
  badge: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: Radii.pill,
  },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, marginTop: Spacing.md },
  countRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    marginTop: Spacing.md,
    paddingTop: Spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  summaryRow: { flexDirection: 'row', alignItems: 'center' },
  summaryCol: { flex: 1, alignItems: 'center', gap: Spacing.xs },
  divider: { width: StyleSheet.hairlineWidth, height: 36 },
});