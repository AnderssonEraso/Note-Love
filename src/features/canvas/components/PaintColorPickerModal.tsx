import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  Platform,
} from 'react-native';
import { useThemedStyles } from '@/hooks/use-theme';
import { BorderRadius, ThemeColors } from '@/constants/theme';

interface PaintColorPickerModalProps {
  visible: boolean;
  currentColor: string;
  onSelectColor: (color: string) => void;
  onClose: () => void;
}

// Matriz de colores básicos estilo Paint + NoteLove
const BASIC_COLORS_GRID = [
  // Fila 1: Rojos y Rosas
  ['#FFC0CB', '#FFB6C1', '#FF69B4', '#FF1493', '#FF2E63', '#E11D48', '#BE123C', '#881337'],
  // Fila 2: Naranjas y Amarillos
  ['#FFFBEB', '#FEF3C7', '#FDE68A', '#FCD34D', '#F59E0B', '#D97706', '#B45309', '#78350F'],
  // Fila 3: Verdes y Mentas
  ['#ECFDF5', '#A7F3D0', '#6EE7B7', '#34D399', '#10B981', '#059669', '#047857', '#064E3B'],
  // Fila 4: Azules y Celestes
  ['#F0F9FF', '#BAE6FD', '#7DD3FC', '#38BDF8', '#0EA5E9', '#0284C7', '#0369A1', '#0C4A6E'],
  // Fila 5: Violetas y Púrpuras
  ['#FAF5FF', '#E9D5FF', '#D8B4FE', '#C084FC', '#A855F7', '#9333EA', '#7E22CE', '#581C87'],
  // Fila 6: Escala de Grises y Negros
  ['#FFFFFF', '#F4F4F5', '#E4E4E7', '#A1A1AA', '#71717A', '#3F3F46', '#18181B', '#000000'],
];

// Espectro de matices (Hue) para selección rápida personalizada
const HUE_SPECTRUM = [
  '#FF0000', '#FF4000', '#FF8000', '#FFBF00', '#FFFF00', '#BFFF00',
  '#80FF00', '#40FF00', '#00FF00', '#00FF40', '#00FF80', '#00FFBF',
  '#00FFFF', '#00BFFF', '#0080FF', '#0040FF', '#0000FF', '#4000FF',
  '#8000FF', '#BF00FF', '#FF00FF', '#FF00BF', '#FF0080', '#FF0040',
];

// Tonos y sombras del color base
function generateShades(baseHex: string): string[] {
  return [
    baseHex,
    adjustBrightness(baseHex, 40),
    adjustBrightness(baseHex, 20),
    adjustBrightness(baseHex, -20),
    adjustBrightness(baseHex, -40),
  ];
}

function adjustBrightness(hex: string, percent: number): string {
  const cleanHex = hex.replace('#', '');
  if (cleanHex.length !== 6) return hex;
  const num = parseInt(cleanHex, 16);
  let r = (num >> 16) + Math.round(255 * (percent / 100));
  let g = ((num >> 8) & 0x00ff) + Math.round(255 * (percent / 100));
  let b = (num & 0x0000ff) + Math.round(255 * (percent / 100));

  r = Math.min(255, Math.max(0, r));
  g = Math.min(255, Math.max(0, g));
  b = Math.min(255, Math.max(0, b));

  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1).toUpperCase()}`;
}

export const PaintColorPickerModal: React.FC<PaintColorPickerModalProps> = ({
  visible,
  currentColor,
  onSelectColor,
  onClose,
}) => {
  const styles = useThemedStyles(getStyles);
  const [tempColor, setTempColor] = useState<string>(currentColor);
  const [recentColors, setRecentColors] = useState<string[]>([
    '#FF2E63', '#A855F7', '#38BDF8', '#10B981', '#F59E0B', '#FFFFFF', '#000000', '#EC4899',
  ]);

  const handleApply = () => {
    onSelectColor(tempColor);
    if (!recentColors.includes(tempColor)) {
      setRecentColors((prev) => [tempColor, ...prev.slice(0, 7)]);
    }
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={styles.dialogCard}>
          {/* Barra de Título estilo Ventana Paint */}
          <View style={styles.windowHeader}>
            <View style={styles.titleGroup}>
              <Text style={styles.paintIcon}>🎨</Text>
              <Text style={styles.windowTitle}>Modificar colores</Text>
            </View>
            <TouchableOpacity style={styles.closeBox} onPress={onClose}>
              <Text style={styles.closeBoxText}>✕</Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.bodyScroll} showsVerticalScrollIndicator={false}>
            {/* 1. Matriz de Colores Básicos */}
            <Text style={styles.sectionLabel}>Colores básicos:</Text>
            <View style={styles.matrixContainer}>
              {BASIC_COLORS_GRID.map((row, rIdx) => (
                <View key={`row_${rIdx}`} style={styles.colorRow}>
                  {row.map((color) => {
                    const isSelected = tempColor.toUpperCase() === color.toUpperCase();
                    return (
                      <TouchableOpacity
                        key={color}
                        style={[
                          styles.swatchCell,
                          { backgroundColor: color },
                          isSelected && styles.swatchCellSelected,
                        ]}
                        onPress={() => setTempColor(color)}
                      >
                        {isSelected && (
                          <View
                            style={[
                              styles.selectedCrosshair,
                              {
                                borderColor:
                                  color === '#FFFFFF' || color === '#F4F4F5' || color === '#FFFBEB'
                                    ? '#000'
                                    : '#FFF',
                              },
                            ]}
                          />
                        )}
                      </TouchableOpacity>
                    );
                  })}
                </View>
              ))}
            </View>

            {/* 2. Espectro Cromático de Matiz (Hue) */}
            <Text style={styles.sectionLabel}>Espectro de matices:</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.spectrumScroll}>
              <View style={styles.spectrumRow}>
                {HUE_SPECTRUM.map((hue) => {
                  const isSelected = tempColor.toUpperCase() === hue.toUpperCase();
                  return (
                    <TouchableOpacity
                      key={hue}
                      style={[
                        styles.spectrumSwatch,
                        { backgroundColor: hue },
                        isSelected && styles.spectrumSwatchSelected,
                      ]}
                      onPress={() => setTempColor(hue)}
                    />
                  );
                })}
              </View>
            </ScrollView>

            {/* 3. Variaciones de Brillo / Sombras del Color Seleccionado */}
            <Text style={styles.sectionLabel}>Gradiente de luminosidad:</Text>
            <View style={styles.shadesRow}>
              {generateShades(tempColor).map((shade, idx) => (
                <TouchableOpacity
                  key={`shade_${idx}_${shade}`}
                  style={[
                    styles.shadeSwatch,
                    { backgroundColor: shade },
                    tempColor.toUpperCase() === shade.toUpperCase() && styles.swatchCellSelected,
                  ]}
                  onPress={() => setTempColor(shade)}
                />
              ))}
            </View>

            {/* 4. Colores Recientes / Personalizados */}
            <Text style={styles.sectionLabel}>Colores recientes:</Text>
            <View style={styles.recentRow}>
              {recentColors.map((c, i) => (
                <TouchableOpacity
                  key={`recent_${i}_${c}`}
                  style={[
                    styles.recentSwatch,
                    { backgroundColor: c },
                    tempColor.toUpperCase() === c.toUpperCase() && styles.swatchCellSelected,
                  ]}
                  onPress={() => setTempColor(c)}
                />
              ))}
            </View>

            {/* 5. Vista Previa de Color Sólido */}
            <View style={styles.previewBoxContainer}>
              <View style={styles.solidBox}>
                <View style={[styles.solidColorSample, { backgroundColor: tempColor }]} />
                <View style={styles.solidTextGroup}>
                  <Text style={styles.solidLabel}>Color Sólido</Text>
                  <Text style={styles.solidHex}>{tempColor.toUpperCase()}</Text>
                </View>
              </View>
            </View>
          </ScrollView>

          {/* Botones de Acción */}
          <View style={styles.footerRow}>
            <TouchableOpacity style={styles.cancelBtn} onPress={onClose}>
              <Text style={styles.cancelBtnText}>Cancelar</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.acceptBtn} onPress={handleApply}>
              <Text style={styles.acceptBtnText}>Aceptar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const getStyles = (colors: ThemeColors, isDark: boolean) =>
  StyleSheet.create({
    overlay: {
      flex: 1,
      backgroundColor: colors.backdrop,
      justifyContent: 'center',
      alignItems: 'center',
      padding: 16,
    },
    dialogCard: {
      width: '100%',
      maxWidth: 380,
      backgroundColor: colors.card,
      borderRadius: BorderRadius.xxl,
      borderWidth: 1.5,
      borderColor: colors.cardBorder,
      overflow: 'hidden',
      maxHeight: '85%',
      ...Platform.select({
        ios: {
          shadowColor: colors.shadow,
          shadowOffset: { width: 0, height: 10 },
          shadowOpacity: isDark ? 0.5 : 0.15,
          shadowRadius: 18,
        },
        android: {
          elevation: 12,
        },
      }),
    },
    windowHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      backgroundColor: colors.surface,
      paddingHorizontal: 16,
      paddingVertical: 12,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    titleGroup: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    paintIcon: {
      fontSize: 16,
    },
    windowTitle: {
      color: colors.text,
      fontSize: 14,
      fontWeight: '700',
      letterSpacing: 0.3,
    },
    closeBox: {
      width: 26,
      height: 26,
      borderRadius: 6,
      backgroundColor: colors.backgroundElement,
      alignItems: 'center',
      justifyContent: 'center',
    },
    closeBoxText: {
      color: colors.textSecondary,
      fontSize: 12,
      fontWeight: '700',
    },
    bodyScroll: {
      paddingHorizontal: 16,
      paddingVertical: 12,
    },
    sectionLabel: {
      color: colors.textSecondary,
      fontSize: 12,
      fontWeight: '600',
      marginBottom: 8,
      marginTop: 6,
    },
    matrixContainer: {
      gap: 6,
      marginBottom: 10,
    },
    colorRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
    },
    swatchCell: {
      width: 34,
      height: 30,
      borderRadius: 6,
      borderWidth: 1.5,
      borderColor: isDark ? 'rgba(255,255,255,0.15)' : 'rgba(0,0,0,0.1)',
      alignItems: 'center',
      justifyContent: 'center',
    },
    swatchCellSelected: {
      borderColor: colors.primary,
      borderWidth: 2.5,
      transform: [{ scale: 1.12 }],
      zIndex: 2,
    },
    selectedCrosshair: {
      width: 12,
      height: 12,
      borderRadius: 6,
      borderWidth: 2,
    },
    spectrumScroll: {
      marginBottom: 10,
    },
    spectrumRow: {
      flexDirection: 'row',
      gap: 6,
      paddingVertical: 4,
    },
    spectrumSwatch: {
      width: 28,
      height: 28,
      borderRadius: 6,
      borderWidth: 1,
      borderColor: colors.border,
    },
    spectrumSwatchSelected: {
      borderColor: colors.primary,
      borderWidth: 2,
      transform: [{ scale: 1.15 }],
    },
    shadesRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginBottom: 10,
    },
    shadeSwatch: {
      flex: 1,
      height: 32,
      marginHorizontal: 3,
      borderRadius: 8,
      borderWidth: 1,
      borderColor: colors.border,
    },
    recentRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginBottom: 12,
    },
    recentSwatch: {
      width: 34,
      height: 30,
      borderRadius: 6,
      borderWidth: 1,
      borderColor: colors.border,
    },
    previewBoxContainer: {
      backgroundColor: colors.surface,
      borderRadius: 12,
      padding: 10,
      borderWidth: 1,
      borderColor: colors.border,
      marginBottom: 8,
    },
    solidBox: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
    },
    solidColorSample: {
      width: 44,
      height: 44,
      borderRadius: 10,
      borderWidth: 2,
      borderColor: colors.border,
    },
    solidTextGroup: {
      flex: 1,
    },
    solidLabel: {
      color: colors.textSecondary,
      fontSize: 11,
      fontWeight: '500',
    },
    solidHex: {
      color: colors.text,
      fontSize: 16,
      fontWeight: '800',
      letterSpacing: 1,
    },
    footerRow: {
      flexDirection: 'row',
      justifyContent: 'flex-end',
      gap: 10,
      paddingHorizontal: 16,
      paddingVertical: 12,
      backgroundColor: colors.surface,
      borderTopWidth: 1,
      borderTopColor: colors.border,
    },
    cancelBtn: {
      paddingHorizontal: 16,
      paddingVertical: 8,
      borderRadius: 10,
      backgroundColor: colors.backgroundElement,
    },
    cancelBtnText: {
      color: colors.text,
      fontSize: 13,
      fontWeight: '600',
    },
    acceptBtn: {
      paddingHorizontal: 20,
      paddingVertical: 8,
      borderRadius: 10,
      backgroundColor: colors.primary,
    },
    acceptBtnText: {
      color: '#FFFFFF',
      fontSize: 13,
      fontWeight: '700',
    },
  });
