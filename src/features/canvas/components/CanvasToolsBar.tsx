import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  useWindowDimensions,
  Platform,
} from 'react-native';
import { BrushType } from '@/types/database';
import { useThemedStyles } from '@/hooks/use-theme';
import { ThemeColors } from '@/constants/theme';

export interface ToolItem {
  id: string;
  type?: BrushType;
  label: string;
  icon: string;
  isSpecial?: 'eraser' | 'background' | 'photo' | 'size' | 'color' | 'layers';
  description: string;
}

export const TOOLS: ToolItem[] = [
  { id: 'pen', type: 'pen', label: 'Pluma', icon: '✏️', description: 'Nítido y fino' },
  { id: 'brush', type: 'brush', label: 'Pincel', icon: '🖌️', description: 'Suave y fluido' },
  { id: 'highlighter', type: 'highlighter', label: 'Marcador', icon: '🖍️', description: 'Translúcido' },
  { id: 'glow', type: 'glow', label: 'Neón', icon: '✨', description: 'Resplandor' },
  { id: 'calligraphy', type: 'calligraphy', label: 'Caligrafía', icon: '🖋️', description: 'Elegante' },
  { id: 'heart', type: 'heart', label: 'Amor', icon: '💖', description: 'Corazones' },
  { id: 'photo', isSpecial: 'photo', label: 'Foto', icon: '📷', description: 'Cámara y fotos' },
  { id: 'layers', isSpecial: 'layers', label: 'Capas', icon: '📑', description: 'Capas de dibujo' },
  { id: 'eraser', isSpecial: 'eraser', label: 'Borrador', icon: '🧹', description: 'Goma suave' },
  { id: 'size', isSpecial: 'size', label: 'Grosor', icon: '📏', description: 'Nivelar trazo' },
  { id: 'color', isSpecial: 'color', label: 'Color', icon: '🎨', description: 'Paleta Paint' },
  { id: 'background', isSpecial: 'background', label: 'Lienzo', icon: '🖼️', description: 'Fondos' },
];

interface CanvasToolsBarProps {
  selectedBrush: BrushType;
  onSelectBrush: (brush: BrushType) => void;
  isEraser: boolean;
  onToggleEraser: (active: boolean) => void;
  isBgPickerOpen: boolean;
  onToggleBgPicker: () => void;
  onOpenPhotoModal: () => void;
  hasBackgroundImage?: boolean;
  onOpenSizeModal: () => void;
  onOpenColorModal: () => void;
  onOpenLayersModal: () => void;
  isLayersOpen?: boolean;
  activeLayerName?: string;
  layersCount?: number;
  activeColor: string;
  currentSize: number;
}

export const CanvasToolsBar: React.FC<CanvasToolsBarProps> = ({
  selectedBrush,
  onSelectBrush,
  isEraser,
  onToggleEraser,
  isBgPickerOpen,
  onToggleBgPicker,
  onOpenPhotoModal,
  hasBackgroundImage = false,
  onOpenSizeModal,
  onOpenColorModal,
  onOpenLayersModal,
  isLayersOpen = false,
  activeLayerName,
  layersCount = 1,
  activeColor,
  currentSize,
}) => {
  const styles = useThemedStyles(getStyles);
  const { width: windowWidth } = useWindowDimensions();

  // Calculamos el ancho de cada tarjeta para que entren exactamente 4 herramientas visibles en pantalla
  const horizontalPadding = 12;
  const gap = 8;
  const visibleItems = 4;
  const availableWidth = windowWidth - horizontalPadding * 2;
  const itemWidth = Math.floor((availableWidth - gap * (visibleItems - 1)) / visibleItems);

  const handleToolPress = (tool: ToolItem) => {
    if (tool.isSpecial === 'eraser') {
      onToggleEraser(!isEraser);
    } else if (tool.isSpecial === 'photo') {
      onOpenPhotoModal();
    } else if (tool.isSpecial === 'layers') {
      onOpenLayersModal();
    } else if (tool.isSpecial === 'background') {
      onToggleBgPicker();
    } else if (tool.isSpecial === 'size') {
      onOpenSizeModal();
    } else if (tool.isSpecial === 'color') {
      onOpenColorModal();
    } else if (tool.type) {
      onSelectBrush(tool.type);
      onToggleEraser(false);
    }
  };

  return (
    <View style={styles.wrapper}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={[styles.scrollContent, { paddingHorizontal: horizontalPadding }]}
        snapToInterval={itemWidth + gap}
        decelerationRate="fast"
      >
        {TOOLS.map((tool) => {
          let isActive = false;
          let activeColorBorder = '#FF2E63';

          if (tool.isSpecial === 'eraser') {
            isActive = isEraser;
            activeColorBorder = '#F43F5E';
          } else if (tool.isSpecial === 'photo') {
            isActive = hasBackgroundImage;
            activeColorBorder = '#EC4899';
          } else if (tool.isSpecial === 'layers') {
            isActive = isLayersOpen;
            activeColorBorder = '#8B5CF6';
          } else if (tool.isSpecial === 'background') {
            isActive = isBgPickerOpen;
            activeColorBorder = '#A855F7';
          } else if (tool.isSpecial === 'size') {
            isActive = false;
          } else if (tool.isSpecial === 'color') {
            isActive = false;
          } else {
            isActive = selectedBrush === tool.type && !isEraser;
            activeColorBorder = activeColor || '#FF2E63';
          }

          return (
            <TouchableOpacity
              key={tool.id}
              activeOpacity={0.7}
              style={[
                styles.toolCard,
                { width: itemWidth, marginRight: gap },
                isActive && [
                  styles.toolCardActive,
                  { borderColor: activeColorBorder, shadowColor: activeColorBorder },
                ],
              ]}
              onPress={() => handleToolPress(tool)}
            >
              {/* Contenido del Ícono o Badge Visual */}
              <View style={[styles.iconBubble, isActive && styles.iconBubbleActive]}>
                {tool.isSpecial === 'color' ? (
                  <View
                    style={[
                      styles.colorDotPreview,
                      { backgroundColor: isEraser ? '#FFF' : activeColor },
                    ]}
                  />
                ) : tool.isSpecial === 'size' ? (
                  <Text style={styles.sizeBadgeText}>{currentSize}px</Text>
                ) : tool.isSpecial === 'layers' ? (
                  <View style={styles.layersBubbleContent}>
                    <Text style={styles.toolIcon}>📑</Text>
                    {layersCount > 1 && (
                      <View style={styles.layersCountBadge}>
                        <Text style={styles.layersCountBadgeText}>{layersCount}</Text>
                      </View>
                    )}
                  </View>
                ) : (
                  <Text style={styles.toolIcon}>{tool.icon}</Text>
                )}
              </View>

              <Text
                style={[styles.toolLabel, isActive && styles.toolLabelActive]}
                numberOfLines={1}
                adjustsFontSizeToFit
              >
                {tool.isSpecial === 'layers' && activeLayerName ? activeLayerName : tool.label}
              </Text>

              {isActive && (
                <View style={[styles.activeDot, { backgroundColor: activeColorBorder }]} />
              )}
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
};

const getStyles = (colors: ThemeColors, isDark: boolean) =>
  StyleSheet.create({
  wrapper: {
    backgroundColor: colors.card,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: colors.border,
    paddingVertical: 8,
  },
  scrollContent: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
  },
  toolCard: {
    height: 64,
    backgroundColor: colors.surface,
    borderRadius: 14,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    paddingVertical: 6,
    paddingHorizontal: 4,
    borderWidth: 1.5,
    borderColor: colors.border,
    position: 'relative' as const,
    ...Platform.select({
      ios: {
        shadowColor: colors.shadow,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: isDark ? 0.2 : 0.05,
        shadowRadius: 4,
      },
      android: {
        elevation: 2,
      },
    }),
  },
  toolCardActive: {
    backgroundColor: isDark ? '#241824' : '#FFE8EE',
    borderWidth: 2,
    borderColor: colors.primary,
    ...Platform.select({
      ios: {
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.4,
        shadowRadius: 8,
      },
      android: {
        elevation: 4,
      },
    }),
  },
  iconBubble: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: isDark ? '#20202E' : '#E2E5F0',
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    marginBottom: 4,
  },
  iconBubbleActive: {
    backgroundColor: isDark ? '#381C2C' : '#FCE7F3',
    transform: [{ scale: 1.08 }],
  },
  toolIcon: {
    fontSize: 16,
  },
  colorDotPreview: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1.5,
    borderColor: isDark ? '#FFFFFF' : '#111827',
  },
  sizeBadgeText: {
    color: colors.primary,
    fontSize: 10,
    fontWeight: '800' as const,
  },
  layersBubbleContent: {
    position: 'relative' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  layersCountBadge: {
    position: 'absolute' as const,
    top: -6,
    right: -8,
    backgroundColor: colors.secondary,
    borderRadius: 6,
    paddingHorizontal: 4,
    paddingVertical: 1,
    minWidth: 14,
    alignItems: 'center' as const,
  },
  layersCountBadgeText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '800' as const,
  },
  toolLabel: {
    color: colors.textSecondary,
    fontSize: 11,
    fontWeight: '600' as const,
    textAlign: 'center' as const,
  },
  toolLabelActive: {
    color: colors.text,
    fontWeight: '700' as const,
  },
  activeDot: {
    position: 'absolute' as const,
    top: 4,
    right: 6,
    width: 6,
    height: 6,
    borderRadius: 3,
  },
});
