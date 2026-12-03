import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ThemeMode } from '../types/models';
import { THEME_PALETTES, ThemeColors } from './tokens';

const THEME_STORAGE_KEY = 'sair_pref_theme';

export const THEMES: Record<'CLASSIC' | 'LIGHT' | 'DARK', ThemeMode> = {
  CLASSIC: 'classic',
  LIGHT: 'light',
  DARK: 'dark',
};

interface ThemeContextValue {
  theme: ThemeMode;
  colors: ThemeColors;
  setTheme: (next: ThemeMode) => void;
  isDark: boolean;
  isClassic: boolean;
  isLight: boolean;
  ready: boolean;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<ThemeMode>('classic');
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let mounted = true;
    AsyncStorage.getItem(THEME_STORAGE_KEY)
      .then((stored) => {
        if (!mounted) return;
        if (stored === 'classic' || stored === 'light' || stored === 'dark') {
          setThemeState(stored);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (mounted) setReady(true);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const setTheme = useCallback((next: ThemeMode) => {
    setThemeState(next);
    AsyncStorage.setItem(THEME_STORAGE_KEY, next).catch(() => {});
  }, []);

  const value = useMemo<ThemeContextValue>(() => {
    const colors = THEME_PALETTES[theme] || THEME_PALETTES.classic;
    return {
      theme,
      colors,
      setTheme,
      isDark: theme === 'dark',
      isClassic: theme === 'classic',
      isLight: theme === 'light',
      ready,
    };
  }, [theme, setTheme, ready]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used within ThemeProvider');
  }
  return ctx;
}
