import { Colors, type Palette, type ThemeMode } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';

export type Theme = {
  mode: ThemeMode;
  colors: Palette;
  isDark: boolean;
};

// Dark-first: only an explicit light scheme switches to the light palette.
export function useTheme(): Theme {
  const scheme = useColorScheme();
  const mode: ThemeMode = scheme === 'light' ? 'light' : 'dark';

  return { mode, colors: Colors[mode], isDark: mode === 'dark' };
}