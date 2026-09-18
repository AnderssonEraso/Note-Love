import React, { createContext, useContext, useEffect, useState, useMemo } from 'react';
import { useColorScheme as useRNColorScheme, Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { Colors, ThemeColors, ThemeMode } from '@/constants/theme';

const THEME_STORAGE_KEY = 'notelove_user_theme_mode';

interface ThemeContextType {
  themeMode: ThemeMode;
  resolvedScheme: 'light' | 'dark';
  colors: ThemeColors;
  isDark: boolean;
  setThemeMode: (mode: ThemeMode) => Promise<void>;
  toggleTheme: () => Promise<void>;
}

export const ThemeContext = createContext<ThemeContextType>({} as ThemeContextType);

export const AppThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const systemScheme = useRNColorScheme();
  const [themeMode, setThemeModeState] = useState<ThemeMode>('system');
  const [isLoaded, setIsLoaded] = useState(false);

  // Load saved theme preference on mount
  useEffect(() => {
    async function loadTheme() {
      try {
        let saved: string | null = null;
        if (Platform.OS === 'web') {
          if (typeof window !== 'undefined' && window.localStorage) {
            saved = window.localStorage.getItem(THEME_STORAGE_KEY);
          }
        } else {
          saved = await SecureStore.getItemAsync(THEME_STORAGE_KEY);
        }

        if (saved === 'light' || saved === 'dark' || saved === 'system') {
          setThemeModeState(saved as ThemeMode);
        }
      } catch (err) {
        console.warn('Could not load theme preference:', err);
      } finally {
        setIsLoaded(true);
      }
    }
    loadTheme();
  }, []);

  const setThemeMode = async (mode: ThemeMode) => {
    setThemeModeState(mode);
    try {
      if (Platform.OS === 'web') {
        if (typeof window !== 'undefined' && window.localStorage) {
          window.localStorage.setItem(THEME_STORAGE_KEY, mode);
        }
      } else {
        await SecureStore.setItemAsync(THEME_STORAGE_KEY, mode);
      }
    } catch (err) {
      console.warn('Could not persist theme preference:', err);
    }
  };

  const toggleTheme = async () => {
    if (themeMode === 'light') {
      await setThemeMode('dark');
    } else if (themeMode === 'dark') {
      await setThemeMode('light');
    } else {
      // If currently system, toggle to opposite of current system
      const currentSystem = systemScheme === 'dark' ? 'dark' : 'light';
      await setThemeMode(currentSystem === 'dark' ? 'light' : 'dark');
    }
  };

  const resolvedScheme: 'light' | 'dark' = useMemo(() => {
    if (themeMode === 'system') {
      return systemScheme === 'dark' ? 'dark' : 'light';
    }
    return themeMode;
  }, [themeMode, systemScheme]);

  const isDark = resolvedScheme === 'dark';
  const colors = Colors[resolvedScheme];

  const value = useMemo(
    () => ({
      themeMode,
      resolvedScheme,
      colors,
      isDark,
      setThemeMode,
      toggleTheme,
    }),
    [themeMode, resolvedScheme, colors, isDark]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};

export function useAppTheme() {
  const context = useContext(ThemeContext);
  if (!context || !context.colors) {
    // Fallback if rendered outside provider
    return {
      themeMode: 'system' as ThemeMode,
      resolvedScheme: 'dark' as const,
      colors: Colors.dark,
      isDark: true,
      setThemeMode: async () => {},
      toggleTheme: async () => {},
    };
  }
  return context;
}
