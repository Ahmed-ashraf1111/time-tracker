import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { ClockButton } from '@/components/clock-button';
import { ErrorState } from '@/components/error-state';
import { GlassCard } from '@/components/glass-card';
import { LedDot } from '@/components/led-dot';
import { Skeleton } from '@/components/skeleton';
import { useToast } from '@/components/toast';
import { MaxContentWidth, Motion, Radii, Spacing, Typography } from '@/constants/theme';
import { useClock } from '@/hooks/use-clock';
import { useTheme } from '@/hooks/use-theme';
import type { BreakRule } from '@/lib/time-types';

// The API sends microseconds for some dates, so cut the fraction to 3 digits.
function parseTime(value: string) {
  return new Date(value.replace(/(\.\d{3})\d+/, '$1')).getTime();
}

function pad(n: number) {
  return n < 10 ? '0' + n : String(n);
}

function formatClock(totalSeconds: number) {
  const s = Math.max(0, Math.floor(totalSeconds));
  return pad(Math.floor(s / 3600)) + ':' + pad(Math.floor((s % 3600) / 60)) + ':' + pad(s % 60);
}

function formatMinutes(total: number) {
  const m = Math.max(0, Math.round(total));
  const h = Math.floor(m / 60);
  if (h === 0) return m + 'm';
  return m % 60 === 0 ? h + 'h' : h + 'h ' + (m % 60) + 'm';
}

// Shows the time in the device time zone.
function formatTime(ms: number) {
  return new Date(ms).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function messageOf(e: unknown) {
  return e instanceof Error ? e.message : 'Something went wrong';
}

export default function ClockScreen() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const clock = useClock();
  const { entry, rules, loading, refreshing, error, busy } = clock;

  const [now, setNow] = useState(Date.now());
  const [summary, setSummary] = useState<{ worked: number; breaks: number; warning: string | null } | null>(null);

  // Tick every second only while there is an open entry.
  useEffect(() => {
    if (!entry) return;
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [entry]);

  const openBreak = entry ? entry.breaks.find((b) => b.end_at === null) : undefined;

  let breakMs = 0;
  if (entry) {
    for (const b of entry.breaks) {
      const start = parseTime(b.start_at);
      const end = b.end_at ? parseTime(b.end_at) : now;
      breakMs += Math.max(0, end - start);
    }
  }
  const clockInMs = entry ? parseTime(entry.clock_in) : 0;
  const workedSeconds = entry ? (now - clockInMs - breakMs) / 1000 : 0;
  const workedMinutes = Math.floor(workedSeconds / 60);
  const breakMinutes = Math.floor(breakMs / 60000);
  const breakSeconds = openBreak ? (now - parseTime(openBreak.start_at)) / 1000 : 0;

  // Find the highest rule that already applies to the worked time.
  let applied: BreakRule | null = null;
  for (const r of rules) {
    if (workedMinutes >= r.minWorkMinutes && (!applied || r.minWorkMinutes > applied.minWorkMinutes)) {
      applied = r;
    }
  }
  const missingBreak = applied ? applied.requiredBreakMinutes - breakMinutes : 0;
  const showWarning = !!entry && !!applied && missingBreak > 0;

  const onClockPress = async () => {
    try {
      if (entry) {
        const result = await clock.clockOut();
        setSummary({ worked: result.workedMinutes, breaks: result.breakMinutes, warning: result.breakWarning });
        toast.show('Clocked out', 'success');
      } else {
        await clock.clockIn();
        setSummary(null);
        toast.show('Clocked in', 'success');
      }
    } catch (e) {
      toast.show(messageOf(e), 'error');
    }
  };

  const onBreakPress = async () => {
    try {
      if (openBreak) {
        await clock.endBreak(openBreak.id);
        toast.show('Break ended', 'success');
      } else {
        await clock.startBreak();
        toast.show('Break started', 'info');
      }
    } catch (e) {
      toast.show(messageOf(e), 'error');
    }
  };

  const today = new Date().toLocaleDateString(undefined, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });

  const accent = openBreak ? colors.warning : colors.success;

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
          onRefresh={clock.refresh}
          tintColor={colors.cyan}
          colors={[colors.cyan]}
         
        />
      }
    >
      <View style={styles.content}>
        <View style={styles.header}>
          <View>
            <View style={styles.titleRow}>
              <Text style={[Typography.title, { color: colors.text }]}>Clock</Text>
              {entry ? <LedDot color={accent} /> : null}
            </View>
            <Text style={[Typography.body, { color: colors.textSecondary }]}>{today}</Text>
          </View>
        </View>

        {loading ? (
          <View style={styles.center}>
            <Skeleton width={196} height={196} radius={98} />
            <Skeleton width={220} height={44} style={styles.gapTop} />
            <Skeleton height={120} radius={Radii.lg} style={styles.gapTop} />
          </View>
        ) : error && !entry ? (
          <ErrorState message={error} onRetry={clock.reload} />
        ) : (
          <>
            <View style={styles.center}>
              <ClockButton active={!!entry} loading={busy === 'clock'} disabled={busy !== null} onPress={onClockPress} />
            </View>

            <Animated.View entering={FadeInDown.duration(Motion.normal)} style={styles.gapTop}>
              <GlassCard glowColor={entry ? accent : undefined}>
                {entry ? (
                  <View style={styles.center}>
                    <Text style={[Typography.label, { color: colors.textMuted }]}>
                      {openBreak ? 'ON BREAK' : 'WORKED TODAY'}
                    </Text>
                    <Text
                      style={[
                        Typography.display,
                        styles.timer,
                        { color: openBreak ? colors.warning : colors.text },
                      ]}
                    >
                      {formatClock(workedSeconds)}
                    </Text>
                    {openBreak ? (
                      <Text style={[Typography.bodyStrong, { color: colors.warning }]}>
                        Break running {formatClock(breakSeconds)}
                      </Text>
                    ) : (
                      <Text style={[Typography.body, { color: colors.textSecondary }]}>
                        Break total {formatMinutes(breakMinutes)}
                      </Text>
                    )}
                    <Button
                      title={openBreak ? 'End break' : 'Start break'}
                      variant={openBreak ? 'primary' : 'ghost'}
                      loading={busy === 'break'}
                      disabled={busy !== null}
                      onPress={onBreakPress}
                      style={styles.breakButton}
                    />
                  </View>
                ) : (
                  <View style={styles.center}>
                    <Text style={[Typography.heading, { color: colors.text }]}>
                      You are not clocked in
                    </Text>
                    <Text style={[Typography.body, { color: colors.textSecondary }]}>
                      Tap the button above to start your shift.
                    </Text>
                  </View>
                )}
              </GlassCard>
            </Animated.View>

            {summary && !entry ? (
              <Animated.View entering={FadeInDown.duration(Motion.normal)} style={styles.gapTop}>
                <GlassCard glowColor={colors.primary}>
                  <Text style={[Typography.label, { color: colors.textMuted }]}>LAST SHIFT SUMMARY</Text>
                  <View style={styles.row}>
                    <View style={styles.col}>
                      <Text style={[Typography.caption, { color: colors.textSecondary }]}>Worked</Text>
                      <Text style={[Typography.heading, { color: colors.text }]}>
                        {formatMinutes(summary.worked)}
                      </Text>
                    </View>
                    <View style={styles.col}>
                      <Text style={[Typography.caption, { color: colors.textSecondary }]}>Breaks</Text>
                      <Text style={[Typography.heading, { color: colors.text }]}>
                        {formatMinutes(summary.breaks)}
                      </Text>
                    </View>
                  </View>
                  {summary.warning ? (
                    <Text style={[Typography.caption, { color: '#F59E0B', marginTop: 12 }]}>
                      {summary.warning}
                    </Text>
                  ) : null}
                </GlassCard>
              </Animated.View>
            ) : null}

            <Animated.View entering={FadeInDown.delay(80).duration(Motion.normal)} style={styles.gapTop}>
              <GlassCard>
                <Text style={[Typography.label, { color: colors.textMuted }]}>PLANNED VS ACTUAL</Text>
                {entry && entry.shifts ? (
                  <View style={styles.row}>
                    <View style={styles.col}>
                      <Text style={[Typography.caption, { color: colors.textSecondary }]}>Planned</Text>
                      <Text style={[Typography.bodyStrong, { color: colors.text }]}>
                        {formatTime(parseTime(entry.shifts.planned_start))} -{' '}
                        {formatTime(parseTime(entry.shifts.planned_end))}
                      </Text>
                      <Text style={[Typography.caption, { color: colors.textSecondary }]}>
                        {entry.shifts.location ?? 'No location'}
                      </Text>
                    </View>
                    <View style={styles.col}>
                      <Text style={[Typography.caption, { color: colors.textSecondary }]}>Actual</Text>
                      <Text style={[Typography.bodyStrong, { color: colors.text }]}>
                        {formatTime(clockInMs)} - now
                      </Text>
                      <Text style={[Typography.caption, { color: colors.textSecondary }]}>
                        {formatMinutes(workedMinutes)} worked
                      </Text>
                    </View>
                  </View>
                ) : entry ? (
                  <View style={styles.row}>
                    <View style={styles.col}>
                      <Text style={[Typography.caption, { color: colors.textSecondary }]}>Planned</Text>
                      <Text style={[Typography.bodyStrong, { color: colors.textMuted }]}>
                        No shift linked
                      </Text>
                    </View>
                    <View style={styles.col}>
                      <Text style={[Typography.caption, { color: colors.textSecondary }]}>Actual</Text>
                      <Text style={[Typography.bodyStrong, { color: colors.text }]}>
                        {formatTime(clockInMs)} - now
                      </Text>
                    </View>
                  </View>
                ) : (
                  <Text style={[Typography.body, styles.gapSmall, { color: colors.textSecondary }]}>
                    Clock in to compare your planned shift with your real time.
                  </Text>
                )}
              </GlassCard>
            </Animated.View>

            <Animated.View entering={FadeInDown.delay(160).duration(Motion.normal)} style={styles.gapTop}>
              <GlassCard glowColor={showWarning ? colors.warning : undefined}>
                <Text style={[Typography.label, { color: colors.textMuted }]}>BREAK RULES</Text>
                {rules.map((r) => (
                  <View key={r.minWorkMinutes} style={styles.ruleRow}>
                    <Ionicons name="cafe-outline" size={18} color={colors.cyan} />
                    <Text style={[Typography.body, { color: colors.text }]}>
                      {r.requiredBreakMinutes} min after {formatMinutes(r.minWorkMinutes)}
                    </Text>
                  </View>
                ))}
                {showWarning ? (
                  <View style={[styles.warning, { backgroundColor: colors.warningSoft }]}>
                    <Ionicons name="warning-outline" size={18} color={colors.warning} />
                    <Text style={[Typography.bodyStrong, styles.warningText, { color: colors.warning }]}>
                      Break required: take {formatMinutes(missingBreak)} more
                    </Text>
                  </View>
                ) : null}
              </GlassCard>
            </Animated.View>
          </>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center' },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.xl,
  },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  center: { alignItems: 'center', gap: Spacing.xs },
  gapTop: { marginTop: Spacing.xl },
  gapSmall: { marginTop: Spacing.sm },
  timer: { fontVariant: ['tabular-nums'], marginVertical: Spacing.xs },
  breakButton: { alignSelf: 'stretch', marginTop: Spacing.lg },
  row: { flexDirection: 'row', gap: Spacing.lg, marginTop: Spacing.md },
  col: { flex: 1, gap: Spacing.xs },
  ruleRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, marginTop: Spacing.md },
  warning: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    padding: Spacing.md,
    borderRadius: Radii.md,
    marginTop: Spacing.lg,
  },
  warningText: { flex: 1 },
});