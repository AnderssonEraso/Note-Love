import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  Platform,
} from 'react-native';
import { BrushType } from '@/types/database';
import { useThemedStyles } from '@/hooks/use-theme';
import { BorderRadius, ThemeColors } from '@/constants/theme';

interface BrushSizeModalProps {
  visible: boolean;
  currentSize: number;
  onSizeChange: (size: number) => void;
  currentColor: string;
  brushType: BrushType;
  isEraser: boolean;
  onClose: () => void;
}

const SIZE_PRESETS = [
  { label: 'Fino', size: 3, desc: '3 px' },
  { label: 'Normal', size: 7, desc: '7 px' },
  { label: 'Medio', size: 12, desc: '12 px' },
  { label: 'Grueso', size: 18, desc: '18 px' },
  { label: 'Extra', size: 26, desc: '26 px' },
  { label: 'Jumbo', size: 38, desc: '38 px' },
];

export const BrushSizeModal: React.FC<BrushSizeModalProps> = ({
  visible,
  currentSize,
  onSizeChange,
  currentColor,
  brushType,
  isEraser,
  onClose,
}) => {
  const styles = useThemedStyles(getStyles);
  const previewColor = isEraser ? '#FFFFFF' : currentColor;
  const isNeon = brushType === 'glow' && !isEraser;
  const isHighlighter = brushType === 'highlighter' && !isEraser;
  const previewOpacity = isHighlighter ? 0.45 : isEraser ? 0.9 : 1;

  const handleStep = (delta: number) => {
    const next = Math.max(2, Math.min(48, currentSize + delta));
    onSizeChange(next);
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.dialogCard}>
          {/* Cabecera */}
          <View style={styles.header}>
            <View style={styles.titleGroup}>
              <Text style={styles.icon}>📏</Text>
              <Text style={styles.title}>Grosor de trazo</Text>
            </View>
            <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
              <Text style={styles.closeBtnText}>✕</Text>
            </TouchableOpacity>
          </View>

          {/* Vista Previa Visual Dinámica */}
          <View style={styles.previewSection}>
            <View style={styles.previewBox}>
              <View
                style={[
                  styles.previewDot,
                  {
                    width: Math.max(currentSize, 4),
                    height: Math.max(currentSize, 4),
                    borderRadius: Math.max(currentSize / 2, 2),
                    backgroundColor: previewColor,
                    opacity: previewOpacity,
                    shadowColor: isNeon ? currentColor : '#000',
                    shadowOpacity: isNeon ? 0.9 : 0.2,
                    shadowRadius: isNeon ? 12 : 3,
                    elevation: isNeon ? 8 : 2,
                  },
                ]}
              />
            </View>
            <Text style={styles.sizeReadout}>{currentSize} px</Text>
          </View>

          {/* Control Stepper (- y +) */}
          <View style={styles.stepperRow}>
            <TouchableOpacity
              style={styles.stepperBtn}
              onPress={() => handleStep(-2)}
              activeOpacity={0.7}
            >
              <Text style={styles.stepperBtnText}>- 2</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.stepperBtn}
              onPress={() => handleStep(-1)}
              activeOpacity={0.7}
            >
              <Text style={styles.stepperBtnText}>- 1</Text>
            </TouchableOpacity>

            <View style={styles.stepperDisplay}>
              <Text style={styles.stepperDisplayText}>{currentSize} px</Text>
            </View>

            <TouchableOpacity
              style={styles.stepperBtn}
              onPress={() => handleStep(1)}
              activeOpacity={0.7}
            >
              <Text style={styles.stepperBtnText}>+ 1</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.stepperBtn}
              onPress={() => handleStep(2)}
              activeOpacity={0.7}
            >
              <Text style={styles.stepperBtnText}>+ 2</Text>
            </TouchableOpacity>
          </View>

          {/* Presets visuales en cuadrícula */}
          <Text style={styles.presetsTitle}>Tamaños rápidos:</Text>
          <View style={styles.presetsGrid}>
            {SIZE_PRESETS.map((p) => {
              const isSelected = Math.abs(currentSize - p.size) <= 1;
              return (
                <TouchableOpacity
                  key={p.label}
                  style={[styles.presetCard, isSelected && styles.presetCardActive]}
                  onPress={() => onSizeChange(p.size)}
                  activeOpacity={0.7}
                >
                  <View
                    style={[
                      styles.presetSampleCircle,
                      {
                        width: Math.min(p.size + 4, 24),
                        height: Math.min(p.size + 4, 24),
                        borderRadius: 12,
                        backgroundColor: isSelected ? '#FFFFFF' : currentColor,
                      },
                    ]}
                  />
                  <Text style={[styles.presetLabel, isSelected && styles.presetLabelActive]}>
                    {p.label}
                  </Text>
                  <Text style={[styles.presetDesc, isSelected && styles.presetDescActive]}>
                    {p.desc}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Botón Listo */}
          <View style={styles.footer}>
            <TouchableOpacity style={styles.doneBtn} onPress={onClose}>
              <Text style={styles.doneBtnText}>Listo ✓</Text>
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
    justifyContent: 'center' as const,
    alignItems: 'center' as const,
    padding: 16,
  },
  dialogCard: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: colors.card,
    borderRadius: BorderRadius.xxl,
    borderWidth: 1.5,
    borderColor: colors.cardBorder,
    overflow: 'hidden' as const,
    ...Platform.select({
      ios: {
        shadowColor: colors.shadow,
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: isDark ? 0.4 : 0.12,
        shadowRadius: 16,
      },
      android: {
        elevation: 10,
      },
    }),
  },
  header: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    backgroundColor: colors.surface,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  titleGroup: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 8,
  },
  icon: {
    fontSize: 16,
  },
  title: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '700' as const,
  },
  closeBtn: {
    width: 26,
    height: 26,
    borderRadius: 6,
    backgroundColor: colors.backgroundElement,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  closeBtnText: {
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: '700' as const,
  },
  previewSection: {
    alignItems: 'center' as const,
    paddingVertical: 16,
    backgroundColor: colors.surfaceSubtle,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  previewBox: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: colors.background,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    marginBottom: 8,
  },
  previewDot: {},
  sizeReadout: {
    color: colors.primary,
    fontSize: 15,
    fontWeight: '800' as const,
    letterSpacing: 0.5,
  },
  stepperRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  stepperBtn: {
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  stepperBtnText: {
    color: colors.text,
    fontSize: 12,
    fontWeight: '700' as const,
  },
  stepperDisplay: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  stepperDisplayText: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '800' as const,
  },
  presetsTitle: {
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: '600' as const,
    paddingHorizontal: 16,
    marginTop: 4,
    marginBottom: 8,
  },
  presetsGrid: {
    flexDirection: 'row' as const,
    flexWrap: 'wrap' as const,
    gap: 8,
    paddingHorizontal: 16,
    marginBottom: 14,
  },
  presetCard: {
    width: '31%',
    backgroundColor: colors.surface,
    borderRadius: 12,
    paddingVertical: 10,
    alignItems: 'center' as const,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  presetCardActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
    transform: [{ scale: 1.04 }],
  },
  presetSampleCircle: {
    marginBottom: 6,
  },
  presetLabel: {
    color: colors.text,
    fontSize: 11,
    fontWeight: '700' as const,
  },
  presetLabelActive: {
    color: '#FFFFFF',
  },
  presetDesc: {
    color: colors.textMuted,
    fontSize: 9,
    fontWeight: '600' as const,
    marginTop: 2,
  },
  presetDescActive: {
    color: '#FFE4EC',
  },
  footer: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    alignItems: 'center' as const,
  },
  doneBtn: {
    width: '100%',
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: colors.primary,
    alignItems: 'center' as const,
  },
  doneBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700' as const,
  },
});
