import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useState } from 'react';
import { Image, Modal, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { ErrorState } from '@/components/error-state';
import { GlassCard } from '@/components/glass-card';
import { Skeleton } from '@/components/skeleton';
import { useToast } from '@/components/toast';
import { Gradients, MaxContentWidth, Motion, Radii, Spacing, Typography, glow } from '@/constants/theme';
import { useProfile } from '@/hooks/use-profile';
import { useTheme } from '@/hooks/use-theme';
import { useAuth } from '@/lib/auth-context';

const AVATAR = 120;

function mimeOf(uri: string) {
  const ext = uri.split('?')[0].split('.').pop()?.toLowerCase();
  if (ext === 'png') return { type: 'image/png', name: 'avatar.png' };
  if (ext === 'webp') return { type: 'image/webp', name: 'avatar.webp' };
  return { type: 'image/jpeg', name: 'avatar.jpg' };
}

type StatCardProps = {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value: string;
  unit?: string;
  color: string;
};

// Small card used for the two stats under the avatar.
function StatCard({ icon, label, value, unit, color }: StatCardProps) {
  const { colors } = useTheme();
  return (
    <GlassCard glowColor={color}>
      <LinearGradient
        colors={[color + '40', color + '0D']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.iconBox, { borderColor: color + '55' }]}
      >
        <Ionicons name={icon} size={20} color={color} />
      </LinearGradient>
      <Text style={[Typography.label, { color: colors.textMuted, marginTop: Spacing.md }]}>{label}</Text>
      <View style={styles.valueRow}>
        <Text style={[Typography.heading, { color: colors.text }]}>{value}</Text>
        {unit ? <Text style={[Typography.caption, { color: colors.textSecondary }]}>{unit}</Text> : null}
      </View>
    </GlassCard>
  );
}

export default function ProfileScreen() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { logout } = useAuth();
  const toast = useToast();
  const { profile, loading, refreshing, uploading, error, refresh, reload, uploadAvatar } = useProfile();

  async function pickAvatar() {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      toast.show('Photo access is needed to change your picture', 'error');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
    });
    if (result.canceled || result.assets.length === 0) return;
    const uri = result.assets[0].uri;
    const m = mimeOf(uri);
    const err = await uploadAvatar(uri, m.name, m.type);
    if (err) toast.show(err, 'error');
    else toast.show('Profile photo updated', 'success');
  }

  const initial = profile?.name ? profile.name.trim().charAt(0).toUpperCase() : '?';
  const [viewerOpen, setViewerOpen] = useState(false);

  // Slow breathing on the avatar ring.
  const breathe = useSharedValue(1);
  useEffect(() => {
    breathe.value = withRepeat(
      withSequence(
        withTiming(1.04, { duration: 1800, easing: Easing.inOut(Easing.quad) }),
        withTiming(1, { duration: 1800, easing: Easing.inOut(Easing.quad) })
      ),
      -1,
      false
    );
  }, [breathe]);
  const breatheStyle = useAnimatedStyle(() => ({ transform: [{ scale: breathe.value }] }));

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
          <Text style={[Typography.title, { color: colors.text }]}>Profile</Text>
          <Text style={[Typography.body, { color: colors.textSecondary }]}>Your account</Text>
        </View>

        {loading ? (
          <View style={styles.list}>
            <View style={styles.center}>
              <Skeleton width={AVATAR} height={AVATAR} radius={AVATAR / 2} />
            </View>
            <Skeleton height={90} radius={Radii.lg} />
            <Skeleton height={52} radius={Radii.lg} />
          </View>
        ) : error && !profile ? (
          <View style={styles.list}>
            <ErrorState message={error} onRetry={reload} />
            <Button title="Sign out" variant="danger" onPress={() => logout()} />
          </View>
        ) : profile ? (
          <View style={styles.list}>
            <Animated.View entering={FadeInDown.duration(Motion.normal)} style={styles.center}>
              <Pressable
                disabled={!profile.avatarUrl}
                onPress={() => setViewerOpen(true)}
                style={[styles.avatarGlow, glow(colors.cyan, 0.5, 24)]}
              >
                <Animated.View style={breatheStyle}>
                  <LinearGradient
                    colors={Gradients.primary as unknown as [string, string, ...string[]]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.ring}
                  >
                    <View style={[styles.avatarInner, { backgroundColor: colors.background }]}>
                      {profile.avatarUrl ? (
                        <Image source={{ uri: profile.avatarUrl }} style={styles.image} />
                      ) : (
                        <Text style={[Typography.display, { color: colors.cyan }]}>{initial}</Text>
                      )}
                    </View>
                  </LinearGradient>
                </Animated.View>
              </Pressable>
              <Text style={[Typography.title, { color: colors.text, marginTop: Spacing.lg }]}>{profile.name}</Text>
              <View style={[styles.roleBadge, { backgroundColor: colors.primarySoft }]}>
                <Text style={[Typography.label, { color: colors.cyan }]}>{profile.role.toUpperCase()}</Text>
              </View>
            </Animated.View>

            <View style={styles.twoCols}>
              <Animated.View entering={FadeInDown.delay(100).duration(Motion.normal)} style={styles.col}>
                <StatCard
                  icon="flag-outline"
                  label="WEEKLY TARGET"
                  value={String(profile.weeklyTargetHours)}
                  unit="hours"
                  color={colors.cyan}
                />
              </Animated.View>
              <Animated.View entering={FadeInDown.delay(180).duration(Motion.normal)} style={styles.col}>
                <StatCard
                  icon="shield-checkmark-outline"
                  label="ROLE"
                  value={profile.role.charAt(0).toUpperCase() + profile.role.slice(1)}
                  color={colors.violet}
                />
              </Animated.View>
            </View>

            <Animated.View entering={FadeInDown.delay(280).duration(Motion.normal)} style={styles.list}>
              <Button
                title={uploading ? 'Uploading...' : 'Change photo'}
                variant="ghost"
                loading={uploading}
                disabled={uploading}
                icon={<Ionicons name="camera-outline" size={20} color={colors.cyan} />}
                onPress={pickAvatar}
              />
              <Button title="Sign out" variant="danger" onPress={() => logout()} />
            </Animated.View>
          </View>
        ) : null}
      </View>

      <Modal visible={viewerOpen} transparent animationType="fade" onRequestClose={() => setViewerOpen(false)}>
        <Pressable style={styles.viewer} onPress={() => setViewerOpen(false)}>
          {profile?.avatarUrl ? (
            <Animated.Image
              entering={FadeIn.duration(Motion.normal)}
              source={{ uri: profile.avatarUrl }}
              style={styles.viewerImage}
              resizeMode="cover"
            />
          ) : null}
        </Pressable>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center' },
  header: { marginBottom: Spacing.xl },
  list: { gap: Spacing.lg },
  center: { alignItems: 'center' },
  avatarGlow: { borderRadius: AVATAR },
  ring: { width: AVATAR + 8, height: AVATAR + 8, borderRadius: (AVATAR + 8) / 2, alignItems: 'center', justifyContent: 'center' },
  avatarInner: { width: AVATAR, height: AVATAR, borderRadius: AVATAR / 2, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  image: { width: AVATAR, height: AVATAR },
  roleBadge: { marginTop: Spacing.sm, paddingHorizontal: Spacing.md, paddingVertical: Spacing.xs, borderRadius: Radii.pill },
  twoCols: { flexDirection: 'row', gap: Spacing.md },
  col: { flex: 1 },
  iconBox: { width: 40, height: 40, borderRadius: Radii.md, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  valueRow: { flexDirection: 'row', alignItems: 'baseline', gap: Spacing.xs },
  viewer: { flex: 1, backgroundColor: 'rgba(5,6,14,0.94)', alignItems: 'center', justifyContent: 'center', padding: Spacing.lg },
  viewerImage: { width: '100%', aspectRatio: 1, borderRadius: Radii.xl },
});