import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { GlassCard } from '@/components/glass-card';
import { LedDot } from '@/components/led-dot';
import { useToast } from '@/components/toast';
import { MaxContentWidth, Radii, Spacing, Typography } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useAuth } from '@/lib/auth-context';

export default function LoginScreen() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const { login } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    if (!email.trim() || !password) {
      toast.show('Enter your email and password', 'error');
      return;
    }
    setLoading(true);
    try {
      await login(email.trim(), password);
    } catch (e) {
      toast.show(e instanceof Error ? e.message : 'Login failed', 'error');
    } finally {
      setLoading(false);
    }
  };

  const inputStyle = [
    styles.input,
    { color: colors.text, borderColor: colors.border, backgroundColor: colors.surfaceStrong },
  ];

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + Spacing.huge, paddingBottom: insets.bottom + Spacing.xl },
        ]}
      >
        <Animated.View entering={FadeInDown.springify()} style={styles.header}>
          <View style={styles.eyebrow}>
            <LedDot color={colors.cyan} size={6} />
            <Text style={[Typography.label, { color: colors.cyan }]}>TIME TRACKER</Text>
          </View>
          <Text style={[Typography.title, { color: colors.text }]}>Welcome back</Text>
          <Text style={[Typography.body, { color: colors.textSecondary }]}>
            Sign in to clock in and manage your shifts.
          </Text>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(120).springify()}>
          <GlassCard glowColor={colors.primary} style={styles.card}>
            <View style={styles.field}>
              <Text style={[Typography.label, { color: colors.textMuted }]}>EMAIL</Text>
              <TextInput
                value={email}
                onChangeText={setEmail}
                placeholder="you@company.com"
                placeholderTextColor={colors.textMuted}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="email-address"
                style={inputStyle}
              />
            </View>
            <View style={styles.field}>
              <Text style={[Typography.label, { color: colors.textMuted }]}>PASSWORD</Text>
              <TextInput
                value={password}
                onChangeText={setPassword}
                placeholder="Your password"
                placeholderTextColor={colors.textMuted}
                secureTextEntry
                autoCapitalize="none"
                style={inputStyle}
                onSubmitEditing={submit}
              />
            </View>
            <Button title="Sign in" loading={loading} onPress={submit} />
          </GlassCard>
        </Animated.View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  content: {
    paddingHorizontal: Spacing.lg,
    gap: Spacing.xl,
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
  },
  header: {
    gap: Spacing.sm,
  },
  eyebrow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  card: {
    gap: Spacing.lg,
  },
  field: {
    gap: Spacing.sm,
  },
  input: {
    height: 52,
    borderRadius: Radii.lg,
    borderWidth: 1,
    paddingHorizontal: Spacing.lg,
    fontFamily: 'Inter_500Medium',
    fontSize: 15,
  },
});