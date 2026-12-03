import type { ThemeMode } from '../types/models';

export interface ThemeColors {
  mode: ThemeMode;
  isDark: boolean;
  canvas: string;
  canvasSubtle: string;
  canvasMuted: string;
  canvasElevated: string;
  canvasGrouped: string;
  textPrimary: string;
  textSecondary: string;
  textTertiary: string;
  border: string;
  borderStrong: string;
  separator: string;
  accent: string;
  accentPressed: string;
  accentSoft: string;
  accentBorder: string;
  sage: string;
  sageSoft: string;
  sageBorder: string;
  danger: string;
  dangerSoft: string;
  warning: string;
  warningSoft: string;
  tabBarBg: string;
  tabBarTint: 'light' | 'dark' | 'default';
  statusBarStyle: 'dark' | 'light';
  shadowColor: string;
}

export const THEME_PALETTES: Record<ThemeMode, ThemeColors> = {
  classic: {
    mode: 'classic',
    isDark: false,
    canvas: '#FAF8F5',
    canvasSubtle: '#F4EFEA',
    canvasMuted: '#EBE4DC',
    canvasElevated: '#FFFFFF',
    canvasGrouped: '#F4EFEA',
    textPrimary: '#231E1A',
    textSecondary: '#7C6B58',
    textTertiary: '#A89279',
    border: '#EEE6DC',
    borderStrong: '#E0D4C5',
    separator: '#E6DDD2',
    accent: '#A3684E',
    accentPressed: '#8E5740',
    accentSoft: '#F4ECE7',
    accentBorder: '#E8D2C7',
    sage: '#6E8270',
    sageSoft: '#EDF1EE',
    sageBorder: '#D0DDD2',
    danger: '#C25444',
    dangerSoft: '#F9EAE7',
    warning: '#C58A3A',
    warningSoft: '#FBF3E6',
    tabBarBg: 'rgba(250, 248, 245, 0.88)',
    tabBarTint: 'light',
    statusBarStyle: 'dark',
    shadowColor: '#2D2621',
  },
  light: {
    mode: 'light',
    isDark: false,
    canvas: '#F7F8FA',
    canvasSubtle: '#EFF1F5',
    canvasMuted: '#E5E8EE',
    canvasElevated: '#FFFFFF',
    canvasGrouped: '#F2F4F7',
    textPrimary: '#0F172A',
    textSecondary: '#475569',
    textTertiary: '#64748B',
    border: '#E2E8F0',
    borderStrong: '#CBD5E1',
    separator: '#E5E7EB',
    accent: '#A3684E',
    accentPressed: '#8E5740',
    accentSoft: '#F5ECE8',
    accentBorder: '#E7CFC5',
    sage: '#2E7D5B',
    sageSoft: '#ECFDF5',
    sageBorder: '#A7F3D0',
    danger: '#DC2626',
    dangerSoft: '#FEF2F2',
    warning: '#D97706',
    warningSoft: '#FFFBEB',
    tabBarBg: 'rgba(255, 255, 255, 0.88)',
    tabBarTint: 'light',
    statusBarStyle: 'dark',
    shadowColor: '#0F172A',
  },
  dark: {
    mode: 'dark',
    isDark: true,
    canvas: '#121214',
    canvasSubtle: '#18181B',
    canvasMuted: '#27272A',
    canvasElevated: '#1E1E22',
    canvasGrouped: '#161619',
    textPrimary: '#FAFAFA',
    textSecondary: '#A1A1AA',
    textTertiary: '#71717A',
    border: '#27272A',
    borderStrong: '#3F3F46',
    separator: '#2C2C30',
    accent: '#E07A5F',
    accentPressed: '#F28C72',
    accentSoft: '#2D1E18',
    accentBorder: '#523126',
    sage: '#52B788',
    sageSoft: '#162B20',
    sageBorder: '#234E37',
    danger: '#EF6461',
    dangerSoft: '#311919',
    warning: '#E9A84C',
    warningSoft: '#2F2516',
    tabBarBg: 'rgba(18, 18, 20, 0.88)',
    tabBarTint: 'dark',
    statusBarStyle: 'light',
    shadowColor: '#000000',
  },
};

export const RADII = {
  sm: 10,
  md: 14,
  lg: 18,
  xl: 22,
  pill: 9999,
};

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
};

export const FONTS = {
  regular: 'IBMPlexSansArabic_400Regular',
  medium: 'IBMPlexSansArabic_500Medium',
  semibold: 'IBMPlexSansArabic_600SemiBold',
  bold: 'IBMPlexSansArabic_700Bold',
  displayRegular: 'Alexandria_400Regular',
  displayMedium: 'Alexandria_500Medium',
  displaySemibold: 'Alexandria_600SemiBold',
  displayBold: 'Alexandria_700Bold',
  latinRegular: 'Inter_400Regular',
  latinMedium: 'Inter_500Medium',
  latinSemibold: 'Inter_600SemiBold',
  latinBold: 'Inter_700Bold',
};

export function cardShadow(colors: ThemeColors) {
  if (colors.isDark) {
    return {
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.25,
      shadowRadius: 4,
      elevation: 1,
    };
  }
  return {
    shadowColor: colors.shadowColor,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.045,
    shadowRadius: 8,
    elevation: 1,
  };
}
