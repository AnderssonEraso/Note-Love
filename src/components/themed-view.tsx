import { View, type ViewProps } from 'react-native';
import { ThemeColorName } from '@/constants/theme';
import { useAppTheme } from '@/context/ThemeContext';

export type ThemedViewProps = ViewProps & {
  lightColor?: string;
  darkColor?: string;
  type?: ThemeColorName;
};

export function ThemedView({ style, lightColor, darkColor, type, ...otherProps }: ThemedViewProps) {
  const { colors, isDark } = useAppTheme();

  const backgroundColor = isDark
    ? darkColor ?? colors[type ?? 'background']
    : lightColor ?? colors[type ?? 'background'];

  return <View style={[{ backgroundColor }, style]} {...otherProps} />;
}
