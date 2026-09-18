import { Platform, StyleSheet, Text, type TextProps } from 'react-native';
import { Fonts, ThemeColorName } from '@/constants/theme';
import { useAppTheme } from '@/context/ThemeContext';

export type ThemedTextProps = TextProps & {
  type?: 'default' | 'title' | 'small' | 'smallBold' | 'subtitle' | 'link' | 'linkPrimary' | 'code' | 'caption';
  themeColor?: ThemeColorName;
  lightColor?: string;
  darkColor?: string;
};

export function ThemedText({
  style,
  type = 'default',
  themeColor,
  lightColor,
  darkColor,
  ...rest
}: ThemedTextProps) {
  const { colors, isDark } = useAppTheme();

  const textColor = isDark
    ? darkColor ?? colors[themeColor ?? 'text']
    : lightColor ?? colors[themeColor ?? 'text'];

  return (
    <Text
      style={[
        { color: textColor },
        type === 'default' && styles.default,
        type === 'title' && styles.title,
        type === 'small' && styles.small,
        type === 'smallBold' && styles.smallBold,
        type === 'subtitle' && styles.subtitle,
        type === 'link' && styles.link,
        type === 'linkPrimary' && { ...styles.linkPrimary, color: colors.primary },
        type === 'code' && styles.code,
        type === 'caption' && { ...styles.caption, color: colors.textSecondary },
        style,
      ]}
      {...rest}
    />
  );
}

const styles = StyleSheet.create({
  small: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '500',
  },
  smallBold: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '700',
  },
  default: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: '400',
  },
  caption: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '500',
  },
  title: {
    fontSize: 32,
    fontWeight: '700',
    lineHeight: 38,
  },
  subtitle: {
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '600',
  },
  link: {
    lineHeight: 24,
    fontSize: 14,
    fontWeight: '500',
  },
  linkPrimary: {
    lineHeight: 24,
    fontSize: 14,
    fontWeight: '600',
  },
  code: {
    fontFamily: Fonts.mono,
    fontWeight: Platform.select({ android: '700' }) ?? '500',
    fontSize: 12,
  },
});
