import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { getStoredTheme, setStoredTheme } from '../services/secureStorage';
import { useAuth } from './AuthContext';

export type AppThemeName = 'Lavender' | 'Light' | 'Dark';

export interface ThemePalette {
  name: AppThemeName;
  isDark: boolean;
  bgTop: string;
  bgMid: string;
  bgBottom: string;
  cardBg: string;
  cardBorder: string;
  surfaceBg: string;
  primary: string;
  primaryText: string;
  pillBg: string;
  textDark: string;
  textMuted: string;
  textSubtle: string;
  borderLight: string;
  drawerColors: [string, string, string];
  modalGradient: [string, string, string];
  inputBg: string;
  suggestionBg: string;
  suggestionBorder: string;
  backBtnBg: string;
}

const PALETTES: Record<AppThemeName, ThemePalette> = {
  Lavender: {
    name: 'Lavender',
    isDark: false,
    bgTop: '#F7F4FF',
    bgMid: '#ECE5FF',
    bgBottom: '#E3DAFF',
    cardBg: 'rgba(255, 255, 255, 0.92)',
    cardBorder: 'rgba(120, 105, 190, 0.16)',
    surfaceBg: '#F8F7FF',
    primary: '#4F46E5',
    primaryText: '#4338CA',
    pillBg: '#E6DFFF',
    textDark: '#12111A',
    textMuted: '#5C586B',
    textSubtle: '#8D899E',
    borderLight: 'rgba(120, 105, 190, 0.16)',
    drawerColors: ['#E3F1FE', '#E6EEFE', '#E5F0FD'],
    modalGradient: ['#FCF2FC', '#F4EEFF', '#EEF2FF'],
    inputBg: '#FFFFFF',
    suggestionBg: 'rgba(255, 255, 255, 0.72)',
    suggestionBorder: '#DCD4FB',
    backBtnBg: 'rgba(255, 255, 255, 0.78)',
  },
  Light: {
    name: 'Light',
    isDark: false,
    bgTop: '#FFFFFF',
    bgMid: '#F8FAFC',
    bgBottom: '#F1F5F9',
    cardBg: '#FFFFFF',
    cardBorder: '#E2E8F0',
    surfaceBg: '#F8FAFC',
    primary: '#4F46E5',
    primaryText: '#4338CA',
    pillBg: '#EEF2FF',
    textDark: '#0F172A',
    textMuted: '#475569',
    textSubtle: '#94A3B8',
    borderLight: '#E2E8F0',
    drawerColors: ['#FFFFFF', '#F8FAFC', '#F1F5F9'],
    modalGradient: ['#FFFFFF', '#F8FAFC', '#F1F5F9'],
    inputBg: '#FFFFFF',
    suggestionBg: '#FFFFFF',
    suggestionBorder: '#CBD5E1',
    backBtnBg: '#F1F5F9',
  },
  Dark: {
    name: 'Dark',
    isDark: true,
    bgTop: '#0B0D14',
    bgMid: '#121524',
    bgBottom: '#181C2E',
    cardBg: '#1E2235',
    cardBorder: 'rgba(167, 139, 250, 0.22)',
    surfaceBg: '#15192B',
    primary: '#7C3AED',
    primaryText: '#C4B5FD',
    pillBg: 'rgba(124, 58, 237, 0.24)',
    textDark: '#F8FAFC',
    textMuted: '#CBD5E1',
    textSubtle: '#94A3B8',
    borderLight: 'rgba(148, 163, 184, 0.2)',
    drawerColors: ['#0F1322', '#14192C', '#181E35'],
    modalGradient: ['#1B1F32', '#171A2B', '#141726'],
    inputBg: '#1E2235',
    suggestionBg: 'rgba(30, 34, 53, 0.9)',
    suggestionBorder: 'rgba(167, 139, 250, 0.35)',
    backBtnBg: 'rgba(255, 255, 255, 0.1)',
  },
};

interface ThemeContextValue {
  themeName: AppThemeName;
  colors: ThemePalette;
  setThemeName: (next: AppThemeName) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [themeName, setThemeState] = useState<AppThemeName>('Lavender');

  useEffect(() => {
    let mounted = true;
    (async () => {
      const savedLocal = await getStoredTheme();
      if (
        mounted &&
        (savedLocal === 'Lavender' || savedLocal === 'Light' || savedLocal === 'Dark')
      ) {
        setThemeState(savedLocal);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    const saved = user?.personalizations?.theme;
    if (saved === 'Lavender' || saved === 'Light' || saved === 'Dark') {
      setThemeState(saved);
      void setStoredTheme(saved);
    }
  }, [user?.personalizations?.theme]);

  const setThemeName = useCallback((next: AppThemeName) => {
    setThemeState(next);
    void setStoredTheme(next);
  }, []);

  return (
    <ThemeContext.Provider
      value={{
        themeName,
        colors: PALETTES[themeName],
        setThemeName,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    return {
      themeName: 'Lavender' as AppThemeName,
      colors: PALETTES.Lavender,
      setThemeName: () => {},
    };
  }
  return ctx;
}

