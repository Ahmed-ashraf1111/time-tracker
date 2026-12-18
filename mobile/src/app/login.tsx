import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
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

type Mode = 'signin' | 'register' | 'forgot';

const COPY: Record<Mode, { title: string; subtitle: string; action: string }> = {
  signin: {
    title: 'Welcome back',
    subtitle: 'Sign in to clock in and manage your shifts.',
    action: 'Sign in',
  },
  register: {
    title: 'Create account',
    subtitle: 'Join your team and start tracking your time.',
    action: 'Create account',
  },
  forgot: {
    title: 'Reset password',
    subtitle: 'Enter your email and we will send you a reset link.',
    action: 'Send reset link',
  },
};

// Text input with a label and a glowing border while focused.
function Field({ label, ...props }: TextInputProps & { label: string }) {
  const { colors } = useTheme();
  const [focused, setFocused] = useState(false);

  return (
    <View style={styles.field}>
      <Text style={[Typography.label, { color: focused ? colors.cyan : colors.textMuted }]}>
        {label}
      </Text>
      <TextInput
        {...props}
        placeholderTextColor={colors.textMuted}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={[
          styles.input,
          {
            color: colors.text,
            backgroundColor: 'rgba(6,8,24,0.55)',
            borderColor: focused ? colors.primary : colors.border,
          },
        ]}
      />
    </View>
  );
}

function LinkText({ text, onPress, color }: { text: string; onPress: () => void; color: string }) {
  return (
    <Pressable onPress={onPress} hitSlop={10} style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}>
      <Text style={[Typography.bodyStrong, { color }]}>{text}</Text>
    </Pressable>
  );
}

export default function LoginScreen() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const { login, register, forgotPassword } = useAuth();

  const [mode, setMode] = useState<Mode>('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const copy = COPY[mode];

  const switchMode = (next: Mode) => {
    setPassword('');
    setMode(next);
  };

  const submit = async () => {
    const cleanEmail = email.trim();

    if (mode === 'forgot') {
      if (!cleanEmail) {
        toast.show('Enter your email', 'error');
        return;
      }
    } else if (!cleanEmail || !password) {
      toast.show('Enter your email and password', 'error');
      return;
    }

    if (mode === 'register') {
      if (name.trim().length < 2) {
        toast.show('Name must be at least 2 characters', 'error');
        return;
      }
      if (password.length < 8) {
        toast.show('Password must be at least 8 characters', 'error');
        return;
      }
    }

    setLoading(true);
    try {
      if (mode === 'signin') {
        await login(cleanEmail, password);
      } else if (mode === 'register') {
        await register(name.trim(), cleanEmail, password);
      } else {
        await forgotPassword(cleanEmail);
        toast.show('If the email exists, a reset link was sent', 'success');
        switchMode('signin');
      }
    } catch (e) {
      toast.show(e instanceof Error ? e.message : 'Something went wrong', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + Spacing.huge + Spacing.xl, paddingBottom: insets.bottom + Spacing.xl },
        ]}
      >
        <Animated.View key={`header-${mode}`} entering={FadeInDown.springify()} style={styles.header}>
          <View style={styles.eyebrow}>
            <LedDot color={colors.cyan} size={6} />
            <Text style={[Typography.label, { color: colors.cyan }]}>TIME TRACKER</Text>
          </View>
          <Text style={[Typography.title, { color: colors.text }]}>{copy.title}</Text>
          <Text style={[Typography.body, { color: colors.textSecondary }]}>{copy.subtitle}</Text>
        </Animated.View>

        <Animated.View key={`card-${mode}`} entering={FadeInDown.delay(100).springify()}>
          <GlassCard glowColor={colors.primary} spin>
            {mode === 'register' && (
              <Field
                label="NAME"
                value={name}
                onChangeText={setName}
                placeholder="Your full name"
                autoCapitalize="words"
                autoCorrect={false}
              />
            )}

            <Field
              label="EMAIL"
              value={email}
              onChangeText={setEmail}
              placeholder="you@company.com"
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
              onSubmitEditing={mode === 'forgot' ? submit : undefined}
            />

            {mode !== 'forgot' && (
              <Field
                label="PASSWORD"
                value={password}
                onChangeText={setPassword}
                placeholder={mode === 'register' ? 'At least 8 characters' : 'Your password'}
                secureTextEntry
                autoCapitalize="none"
                onSubmitEditing={submit}
              />
            )}

            {mode === 'signin' && (
              <View style={styles.forgotRow}>
                <LinkText text="Forgot password?" color={colors.cyan} onPress={() => switchMode('forgot')} />
              </View>
            )}

            <Button title={copy.action} loading={loading} onPress={submit} />
          </GlassCard>
        </Animated.View>

        <Animated.View key={`footer-${mode}`} entering={FadeInDown.delay(200).springify()} style={styles.footer}>
          {mode === 'signin' ? (
            <>
              <Text style={[Typography.body, { color: colors.textSecondary }]}>New here?</Text>
              <LinkText text="Create account" color={colors.cyan} onPress={() => switchMode('register')} />
            </>
          ) : (
            <>
              <Text style={[Typography.body, { color: colors.textSecondary }]}>
                {mode === 'register' ? 'Already have an account?' : 'Remembered it?'}
              </Text>
              <LinkText text="Sign in" color={colors.cyan} onPress={() => switchMode('signin')} />
            </>
          )}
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
  field: {
    gap: Spacing.sm,
    marginBottom: Spacing.lg,
  },
  input: {
    height: 52,
    borderRadius: Radii.lg,
    borderWidth: 1,
    paddingHorizontal: Spacing.lg,
    fontFamily: 'Inter_500Medium',
    fontSize: 15,
  },
  forgotRow: {
    alignItems: 'flex-end',
    marginTop: -Spacing.xs,
    marginBottom: Spacing.lg,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: Spacing.sm,
  },
});