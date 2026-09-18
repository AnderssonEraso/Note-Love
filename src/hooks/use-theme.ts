import { useMemo } from 'react';
import { StyleSheet } from 'react-native';
import { useAppTheme } from '@/context/ThemeContext';
import { ThemeColors } from '@/constants/theme';

/**
 * Returns the active color palette based on user preference and color scheme.
 */
export function useTheme(): ThemeColors {
  const { colors } = useAppTheme();
  return colors;
}

/**
 * Custom hook to generate theme-aware styles using StyleSheet.create.
 * Recomputed only when theme colors or dark mode changes.
 *
 * Example:
 * const styles = useThemedStyles((colors, isDark) => ({
 *   container: { backgroundColor: colors.background },
 *   text: { color: colors.text }
 * }));
 */
export function useThemedStyles<T extends StyleSheet.NamedStyles<T>>(
  styleFactory: (colors: ThemeColors, isDark: boolean) => T
): T {
  const { colors, isDark } = useAppTheme();
  return useMemo(() => StyleSheet.create(styleFactory(colors, isDark)), [colors, isDark]);
}
