import { StyleSheet, ViewStyle, TextStyle } from 'react-native';
import { Colors, Spacing, BorderRadius, Typography, Shadows, ThemeColors } from '@/constants/theme';

/**
 * Creates standardized global styles given the active theme colors.
 */
export const createGlobalStyles = (colors: ThemeColors, isDark: boolean) => {
  return StyleSheet.create({
    // Main screen container
    screenContainer: {
      flex: 1,
      backgroundColor: colors.background,
    },
    screenContent: {
      paddingHorizontal: Spacing.three,
      paddingBottom: Spacing.six,
    },
    
    // Cards
    card: {
      backgroundColor: colors.card,
      borderRadius: BorderRadius.xl,
      borderWidth: 1,
      borderColor: colors.cardBorder,
      padding: Spacing.three,
      marginBottom: Spacing.three,
      ...(isDark ? {} : Shadows.subtle),
    },
    cardElevated: {
      backgroundColor: colors.cardElevated,
      borderRadius: BorderRadius.xl,
      borderWidth: 1,
      borderColor: colors.cardBorder,
      padding: Spacing.four,
      ...(isDark ? Shadows.medium : Shadows.subtle),
    },

    // Header & Titles
    headerBar: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: Spacing.three,
      paddingVertical: Spacing.two,
    },
    title: {
      ...Typography.h1,
      color: colors.text,
    },
    subtitle: {
      ...Typography.body,
      color: colors.textSecondary,
    },
    sectionLabel: {
      ...Typography.caption,
      color: colors.textSecondary,
      fontWeight: '700',
      letterSpacing: 1,
      textTransform: 'uppercase',
      marginBottom: Spacing.two,
    },

    // Buttons
    buttonPrimary: {
      backgroundColor: colors.primary,
      paddingVertical: Spacing.three,
      paddingHorizontal: Spacing.four,
      borderRadius: BorderRadius.lg,
      alignItems: 'center',
      justifyContent: 'center',
      flexDirection: 'row',
      gap: Spacing.two,
      ...Shadows.glow(colors.primary),
    },
    buttonPrimaryText: {
      color: '#FFFFFF',
      fontSize: 15,
      fontWeight: '700',
    },
    buttonSecondary: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      paddingVertical: Spacing.three,
      paddingHorizontal: Spacing.four,
      borderRadius: BorderRadius.lg,
      alignItems: 'center',
      justifyContent: 'center',
      flexDirection: 'row',
      gap: Spacing.two,
    },
    buttonSecondaryText: {
      color: colors.text,
      fontSize: 14,
      fontWeight: '600',
    },
    buttonGhost: {
      paddingVertical: Spacing.two,
      paddingHorizontal: Spacing.three,
      borderRadius: BorderRadius.md,
      alignItems: 'center',
      justifyContent: 'center',
    },
    buttonGhostText: {
      color: colors.textSecondary,
      fontSize: 13,
      fontWeight: '600',
    },

    // Inputs
    input: {
      backgroundColor: colors.inputBackground,
      borderWidth: 1,
      borderColor: colors.inputBorder,
      borderRadius: BorderRadius.md,
      paddingHorizontal: Spacing.three,
      paddingVertical: Spacing.three,
      color: colors.text,
      fontSize: 15,
    },
    inputLabel: {
      ...Typography.caption,
      color: colors.textSecondary,
      fontWeight: '600',
      marginBottom: Spacing.one,
    },

    // Badges & Pills
    badge: {
      backgroundColor: colors.badgeBackground,
      paddingHorizontal: Spacing.two + Spacing.one,
      paddingVertical: Spacing.one,
      borderRadius: BorderRadius.full,
      alignSelf: 'flex-start',
    },
    badgeText: {
      color: colors.badgeText,
      fontSize: 12,
      fontWeight: '700',
    },

    // Separators
    divider: {
      height: 1,
      backgroundColor: colors.separator,
      marginVertical: Spacing.three,
    },

    // Centered empty states
    emptyStateContainer: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: Spacing.four,
      paddingVertical: Spacing.six,
      gap: Spacing.two,
    },
  });
};
