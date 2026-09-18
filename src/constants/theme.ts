import { Platform } from 'react-native';

export const Colors = {
  light: {
    // Backgrounds
    background: '#F8F9FC',
    backgroundElement: '#EEF0F6',
    backgroundSelected: '#E2E5F0',
    card: '#FFFFFF',
    cardBorder: '#E5E7EB',
    cardElevated: '#FFFFFF',
    surface: '#F3F4F8',
    surfaceSubtle: '#F9FAFB',

    // Text colors
    text: '#111827',
    textSecondary: '#6B7280',
    textMuted: '#9CA3AF',
    textInverse: '#FFFFFF',

    // Brand & Accents
    primary: '#FF2E63',
    primaryHover: '#E02454',
    primaryLight: '#FFE8EE',
    primaryMuted: '#FF8DA6',
    secondary: '#8B5CF6',
    secondaryLight: '#F3E8FF',

    // Functional colors
    border: '#E5E7EB',
    borderSubtle: '#F3F4F6',
    borderActive: '#FF2E63',
    separator: '#E5E7EB',
    error: '#EF4444',
    errorLight: '#FEE2E2',
    success: '#10B981',
    successLight: '#D1FAE5',
    warning: '#F59E0B',
    warningLight: '#FEF3C7',

    // Overlays & Shadows
    backdrop: 'rgba(0, 0, 0, 0.45)',
    shadow: '#000000',
    inputBackground: '#F3F4F8',
    inputBorder: '#E5E7EB',
    inputPlaceholder: '#9CA3AF',
    badgeBackground: '#FFE8EE',
    badgeText: '#FF2E63',
  },
  dark: {
    // Backgrounds
    background: '#0B0B0F',
    backgroundElement: '#1A1A24',
    backgroundSelected: '#252533',
    card: '#14141C',
    cardBorder: '#272736',
    cardElevated: '#1A1A24',
    surface: '#151520',
    surfaceSubtle: '#12121A',

    // Text colors
    text: '#FFFFFF',
    textSecondary: '#A1A1B2',
    textMuted: '#6B6B80',
    textInverse: '#0B0B0F',

    // Brand & Accents
    primary: '#FF2E63',
    primaryHover: '#FF4D7B',
    primaryLight: '#3D1525',
    primaryMuted: '#A0304D',
    secondary: '#A855F7',
    secondaryLight: '#2E184A',

    // Functional colors
    border: '#272736',
    borderSubtle: '#1E1E2A',
    borderActive: '#FF2E63',
    separator: '#20202C',
    error: '#F87171',
    errorLight: '#3D171A',
    success: '#34D399',
    successLight: '#0F3325',
    warning: '#FBBF24',
    warningLight: '#3D3012',

    // Overlays & Shadows
    backdrop: 'rgba(0, 0, 0, 0.75)',
    shadow: '#000000',
    inputBackground: '#161622',
    inputBorder: '#2B2B3D',
    inputPlaceholder: '#6B6B80',
    badgeBackground: '#351624',
    badgeText: '#FF6B8B',
  },
} as const;

export type ThemeColors = Record<keyof typeof Colors.light, string>;
export type ThemeColorName = keyof ThemeColors;
export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;
export type ThemeMode = 'light' | 'dark' | 'system';

export const Fonts = Platform.select({
  ios: {
    sans: 'system-ui',
    serif: 'ui-serif',
    rounded: 'ui-rounded',
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
    serif: "Georgia, Cambria, 'Times New Roman', Times, serif",
    rounded: "'SF Pro Rounded', 'Arial Rounded MT Bold', sans-serif",
    mono: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
  },
});

export const Spacing = {
  none: 0,
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 48,
  seven: 64,
} as const;

export const BorderRadius = {
  none: 0,
  xs: 6,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 28,
  full: 9999,
} as const;

export const Typography = {
  h1: {
    fontSize: 32,
    lineHeight: 38,
    fontWeight: '700' as const,
  },
  h2: {
    fontSize: 24,
    lineHeight: 30,
    fontWeight: '700' as const,
  },
  h3: {
    fontSize: 20,
    lineHeight: 26,
    fontWeight: '600' as const,
  },
  bodyLarge: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: '400' as const,
  },
  body: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '400' as const,
  },
  caption: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '500' as const,
  },
  tiny: {
    fontSize: 10,
    lineHeight: 14,
    fontWeight: '600' as const,
  },
} as const;

export const Shadows = {
  subtle: Platform.select({
    web: {
      boxShadow: '0px 2px 6px rgba(0, 0, 0, 0.08)',
    },
    default: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.08,
      shadowRadius: 6,
      elevation: 2,
    },
  }) as any,
  medium: Platform.select({
    web: {
      boxShadow: '0px 4px 12px rgba(0, 0, 0, 0.15)',
    },
    default: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.15,
      shadowRadius: 12,
      elevation: 5,
    },
  }) as any,
  glow: (color: string) =>
    Platform.select({
      web: {
        boxShadow: `0px 4px 12px ${color}59`,
      },
      default: {
        shadowColor: color,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.35,
        shadowRadius: 12,
        elevation: 6,
      },
    }) as any,
};

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 800;
