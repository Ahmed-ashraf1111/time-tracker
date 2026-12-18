import { Ionicons } from '@expo/vector-icons';
import { useMemo } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { GlassCard } from '@/components/glass-card';
import { LedDot } from '@/components/led-dot';
import { Skeleton } from '@/components/skeleton';
import { StatusBadge } from '@/components/status-badge';
import { MaxContentWidth, Motion, Radii, Spacing, Typography } from '@/constants/theme';
import { useHistory } from '@/hooks/use-history';
import { useTheme } from '@/hooks/use-theme';
import type { HistoryEntry } from '@/lib/time-types';

const DAILY_TARGET_MIN = 8 * 60;
const WEEKLY_TARGET_MIN = 40 * 60;

// Microsecond timestamps from the API are cut to milliseconds before parsing.
function parseTime(value: string) {
  return new Date(value.replace(/(\.\d{3})\d+/, '$1')).getTime();
}

function formatTime(ms: number) {
  return new Date(ms).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function formatDay(ms: number) {
  return new Date(ms).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' });
}

function formatMinutes(total: number) {
  const m = Math.max(0, Math.round(total));
  const h = Math.floor(m / 60);
  if (h === 0) return m + 'm';
  return m % 60 === 0 ? h + 'h' : h + 'h ' + (m % 60) + 'm';
}

function startOfDay(ms: number) {
  const d = new Date(ms);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

// Monday based start of the week in device time.
function startOfWeek(ms: number) {
  const d = new Date(startOfDay(ms));
  const diff = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - diff);
  return d.getTime();
}

// Net minutes of a closed entry: presence minus breaks.
function netMinutes(e: HistoryEntry) {
  if (!e.clock_out) return 0;
  const start = parseTime(e.clock_in);
  const end = parseTime(e.clock_out);
  const paused = e.breaks.reduce((sum, b) => {
    const bs = parseTime(b.start_at);
    const be = b.end_at ? parseTime(b.end_at) : end;
    return sum + Math.max(0, be - bs);
  }, 0);
  return Math.max(0, (end - start - paused) / 60000);
}

type DayGroup = { key: number; entries: HistoryEntry[]; minutes: number };

export default function HistoryScreen() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { entries, loading, refreshing, loadingMore, error, total, refresh, reload, loadMore } = useHistory();

  const days = useMemo(() => {
    const map = new Map<number, DayGroup>();
    for (const e of entries) {
      const key = startOfDay(parseTime(e.clock_in));
      let g = map.get(key);
      if (!g) {
        g = { key, entries: [], minutes: 0 };
        map.set(key, g);
      }
      g.entries.push(e);
      g.minutes += netMinutes(e);
    }
    return [...map.values()].sort((a, b) => b.key - a.key);
  }, [entries]);

  const weekStart = startOfWeek(Date.now());
  const weekMinutes = days.filter((d) => d.key >= weekStart).reduce((sum, d) => sum + d.minutes, 0);
  const weekOvertime = Math.max(0, weekMinutes - WEEKLY_TARGET_MIN);
  const progress = Math.min(1, weekMinutes / WEEKLY_TARGET_MIN);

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
          <Text style={[Typography.title, { color: colors.text }]}>History</Text>
          <Text style={[Typography.body, { color: colors.textSecondary }]}>Your worked hours by day</Text>
        </View>

        {loading ? (
          <View style={styles.list}>
            <Skeleton height={120} radius={Radii.lg} />
            <Skeleton height={110} radius={Radii.lg} />
            <Skeleton height={110} radius={Radii.lg} />
          </View>
        ) : error && entries.length === 0 ? (
          <ErrorState message={error} onRetry={reload} />
        ) : entries.length === 0 ? (
          <EmptyState title="No time entries yet" message="Clock in from the Clock tab and your hours will show up here." />
        ) : (
          <View style={styles.list}>
            <Animated.View entering={FadeInDown.duration(Motion.normal)}>
              <GlassCard glowColor={weekOvertime > 0 ? colors.warning : colors.violet.slice(0, 7)}>
                <Text style={[Typography.label, { color: colors.textMuted }]}>THIS WEEK</Text>
                <View style={styles.weekRow}>
                  <Text style={[Typography.title, { color: colors.cyan }]}>{formatMinutes(weekMinutes)}</Text>
                  <Text style={[Typography.body, { color: colors.textSecondary }]}>
                    {'of 40h  |  ' + Math.round(progress * 100) + '%'}
                  </Text>
                  {weekOvertime > 0 ? (
                    <View style={[styles.otPill, { backgroundColor: colors.warningSoft }]}>
                      <Text style={[Typography.label, { color: colors.warning }]}>
                        {'+' + formatMinutes(weekOvertime) + ' OT'}
                      </Text>
                    </View>
                  ) : null}
                </View>
                <View style={[styles.track, { backgroundColor: colors.skeleton }]}>
                  <View
                    style={[
                      styles.fill,
                      { width: progress * 100 + '%', backgroundColor: weekOvertime > 0 ? colors.warning : colors.cyan },
                    ]}
                  />
                </View>
              </GlassCard>
            </Animated.View>

            {days.map((g, i) => {
              const overtime = Math.max(0, g.minutes - DAILY_TARGET_MIN);
              const firstEarlier = g.key < weekStart && (i === 0 || days[i - 1].key >= weekStart);
              return (
                <Animated.View key={g.key} entering={FadeInDown.delay(Math.min(i, 8) * 60 + 60).duration(Motion.normal)}>
                  {firstEarlier ? (
                    <Text style={[Typography.label, styles.sectionLabel, { color: colors.textMuted }]}>EARLIER</Text>
                  ) : null}
                  <GlassCard>
                    <View style={styles.dayTop}>
                      <Text style={[Typography.heading, styles.dayTitle, { color: colors.text }]}>{formatDay(g.key)}</Text>
                      {overtime > 0 ? (
                        <View style={[styles.otPill, { backgroundColor: colors.warningSoft }]}>
                          <Text style={[Typography.label, { color: colors.warning }]}>
                            {'+' + formatMinutes(overtime) + ' OT'}
                          </Text>
                        </View>
                      ) : null}
                    </View>
                    <Text style={[Typography.bodyStrong, { color: colors.violet }]}>
                      {formatMinutes(g.minutes) + ' worked'}
                    </Text>

                    {g.entries.map((e) => {
                      const inMs = parseTime(e.clock_in);
                      const open = !e.clock_out;
                      return (
                        <View key={e.id} style={[styles.entryRow, { borderTopColor: colors.border }]}>
                          <View style={styles.entryMain}>
                            <View style={styles.timeRow}>
                              {open ? <LedDot color={colors.success} size={6} /> : (
                                <Ionicons name="time-outline" size={16} color={colors.cyan} />
                              )}
                              <Text style={[Typography.body, { color: colors.text }]}>
                                {formatTime(inMs) + ' - ' + (open ? 'now' : formatTime(parseTime(e.clock_out as string)))}
                              </Text>
                            </View>
                            <Text style={[Typography.caption, { color: colors.textSecondary }]}>
                              {open ? 'In progress' : formatMinutes(netMinutes(e)) + ' net'}
                              {e.breaks.length > 0 ? '  |  ' + e.breaks.length + (e.breaks.length === 1 ? ' break' : ' breaks') : ''}
                            </Text>
                          </View>
                          <StatusBadge status={e.status} />
                        </View>
                      );
                    })}
                  </GlassCard>
                </Animated.View>
              );
            })}

            {entries.length < total ? (
              <Button title={loadingMore ? 'Loading...' : 'Load more'} variant="ghost" loading={loadingMore} onPress={loadMore} />
            ) : null}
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
  weekRow: { flexDirection: 'row', alignItems: 'baseline', gap: Spacing.sm, marginTop: Spacing.xs },
  track: { height: 8, borderRadius: Radii.pill, overflow: 'hidden', marginTop: Spacing.md },
  fill: { height: 8, borderRadius: Radii.pill },
  otPill: { paddingHorizontal: Spacing.md, paddingVertical: Spacing.xs, borderRadius: Radii.pill },
  dayTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: Spacing.sm },
  dayTitle: { flex: 1 },
  entryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.md,
    marginTop: Spacing.md,
    paddingTop: Spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  entryMain: { flex: 1, gap: Spacing.xxs },
  timeRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  sectionLabel: { marginBottom: Spacing.sm, marginTop: Spacing.sm },
});