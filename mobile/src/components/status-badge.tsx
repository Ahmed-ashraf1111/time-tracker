import { StyleSheet, Text, View } from 'react-native';

import { Radii, Spacing, Typography } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type BadgeStatus = 'pending' | 'approved' | 'corrected';

type StatusBadgeProps = {
  status: BadgeStatus;
};

const LABELS: Record<BadgeStatus, string> = {
  pending: 'Pending',
  approved: 'Approved',
  corrected: 'Corrected',
};

// Small colored pill that shows the review status of a time entry.
export function StatusBadge({ status }: StatusBadgeProps) {
  const { colors } = useTheme();

  const palette = {
    pending: { fg: colors.warning, bg: colors.warningSoft },
    approved: { fg: colors.success, bg: colors.successSoft },
    corrected: { fg: colors.info, bg: colors.primarySoft },
  }[status];

  return (
    <View style={[styles.pill, { backgroundColor: palette.bg, borderColor: palette.fg }]}>
      <View style={[styles.dot, { backgroundColor: palette.fg }]} />
      <Text style={[Typography.caption, { color: palette.fg }]}>{LABELS[status]}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    alignSelf: 'flex-start',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: Radii.pill,
    borderWidth: StyleSheet.hairlineWidth,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
});