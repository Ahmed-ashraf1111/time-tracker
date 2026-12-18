import '@/global.css';

// Aurora Glow design system tokens (dark-first, light theme as a bonus).

export type Palette = {
  background: string;
  backgroundAlt: string;
  surface: string;
  surfaceStrong: string;
  border: string;
  borderStrong: string;
  text: string;
  textSecondary: string;
  textMuted: string;
  primary: string;
  primarySoft: string;
  violet: string;
  cyan: string;
  success: string;
  successSoft: string;
  danger: string;
  dangerSoft: string;
  warning: string;
  warningSoft: string;
  info: string;
  overlay: string;
  skeleton: string;
  skeletonHighlight: string;
  auroraA: string;
  auroraB: string;
  auroraC: string;
};

export const Colors: { dark: Palette; light: Palette } = {
  dark: {
    background: '#0A0B14',
    backgroundAlt: '#11132A',
    surface: 'rgba(14,16,38,0.62)',
    surfaceStrong: 'rgba(255,255,255,0.10)',
    border: 'rgba(255,255,255,0.14)',
    borderStrong: 'rgba(255,255,255,0.22)',
    text: '#F5F6FF',
    textSecondary: '#B4B8D6',
    textMuted: '#7C80A3',
    primary: '#6366F1',
    primarySoft: 'rgba(99,102,241,0.18)',
    violet: '#8B5CF6',
    cyan: '#22D3EE',
    success: '#10B981',
    successSoft: 'rgba(16,185,129,0.18)',
    danger: '#F43F5E',
    dangerSoft: 'rgba(244,63,94,0.18)',
    warning: '#F59E0B',
    warningSoft: 'rgba(245,158,11,0.18)',
    info: '#38BDF8',
    overlay: 'rgba(5,6,14,0.72)',
    skeleton: 'rgba(255,255,255,0.06)',
    skeletonHighlight: 'rgba(255,255,255,0.16)',
    auroraA: '#6366F1',
    auroraB: '#8B5CF6',
    auroraC: '#14B8A6',
  },
  light: {
    background: '#F5F6FF',
    backgroundAlt: '#E9EBFF',
    surface: 'rgba(255,255,255,0.72)',
    surfaceStrong: 'rgba(255,255,255,0.92)',
    border: 'rgba(79,70,229,0.14)',
    borderStrong: 'rgba(79,70,229,0.32)',
    text: '#12132B',
    textSecondary: '#4B4F72',
    textMuted: '#8286A8',
    primary: '#4F46E5',
    primarySoft: 'rgba(79,70,229,0.12)',
    violet: '#7C3AED',
    cyan: '#0891B2',
    success: '#059669',
    successSoft: 'rgba(5,150,105,0.14)',
    danger: '#E11D48',
    dangerSoft: 'rgba(225,29,72,0.12)',
    warning: '#D97706',
    warningSoft: 'rgba(217,119,6,0.14)',
    info: '#0284C7',
    overlay: 'rgba(18,19,43,0.45)',
    skeleton: 'rgba(79,70,229,0.07)',
    skeletonHighlight: 'rgba(79,70,229,0.18)',
    auroraA: '#818CF8',
    auroraB: '#A78BFA',
    auroraC: '#5EEAD4',
  },
};

export type ThemeMode = keyof typeof Colors;

export const Gradients = {
  primary: ['#6366F1', '#8B5CF6'] as const,
  clockIn: ['#10B981', '#14B8A6'] as const,
  clockOut: ['#F43F5E', '#FB7185'] as const,
  warning: ['#F59E0B', '#FBBF24'] as const,
};

export const Spacing = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  huge: 48,
} as const;

export const Radii = {
  sm: 8,
  md: 12,
  lg: 18,
  xl: 24,
  pill: 999,
} as const;

export const FontFamily = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
} as const;

export const Typography = {
  display: { fontFamily: FontFamily.bold, fontSize: 44, lineHeight: 52, letterSpacing: -1 },
  title: { fontFamily: FontFamily.bold, fontSize: 28, lineHeight: 34, letterSpacing: -0.5 },
  heading: { fontFamily: FontFamily.semibold, fontSize: 20, lineHeight: 26 },
  body: { fontFamily: FontFamily.regular, fontSize: 15, lineHeight: 22 },
  bodyStrong: { fontFamily: FontFamily.semibold, fontSize: 15, lineHeight: 22 },
  caption: { fontFamily: FontFamily.medium, fontSize: 12, lineHeight: 16, letterSpacing: 0.3 },
  label: { fontFamily: FontFamily.semibold, fontSize: 11, lineHeight: 14, letterSpacing: 1 },
} as const;

export const Motion = {
  fast: 150,
  normal: 280,
  slow: 600,
  spring: { damping: 14, stiffness: 160, mass: 0.8 },
  press: { damping: 18, stiffness: 320, mass: 0.6 },
} as const;

// Colored glow used instead of a gray shadow (iOS uses shadow*, Android uses elevation).
export function glow(color: string, intensity = 0.55, radius = 18) {
  return {
    shadowColor: color,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: intensity,
    shadowRadius: radius,
    elevation: 8,
  };
}

export const MaxContentWidth = 560;