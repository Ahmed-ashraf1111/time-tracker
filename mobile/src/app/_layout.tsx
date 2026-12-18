import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  useFonts,
} from '@expo-google-fonts/inter';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AuroraBackground } from '@/components/aurora-background';
import { ToastProvider } from '@/components/toast';
import { useTheme } from '@/hooks/use-theme';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const { colors, isDark } = useTheme();
  const [fontsLoaded] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
  });

  useEffect(() => {
    if (fontsLoaded) SplashScreen.hideAsync();
  }, [fontsLoaded]);

  if (!fontsLoaded) return null;

  return (
    <SafeAreaProvider>
      <View style={{ flex: 1, backgroundColor: colors.background }}>
        <AuroraBackground />
        <StatusBar style={isDark ? 'light' : 'dark'} />
        <ToastProvider>
          <ThemeProvider
            value={{
              ...(isDark ? DarkTheme : DefaultTheme),
              colors: {
                ...(isDark ? DarkTheme : DefaultTheme).colors,
                background: 'transparent',
                card: 'transparent',
              },
            }}
          >
          <Stack
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: 'transparent' },
              animation: 'fade',
            }}
          />
                    </ThemeProvider>
        </ToastProvider>
      </View>
    </SafeAreaProvider>
  );
}