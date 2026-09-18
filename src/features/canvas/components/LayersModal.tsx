import React from 'react';
import {
  View,
  Text,
  Modal,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Platform,
  Alert,
} from 'react-native';
import { CanvasLayer, CanvasStroke } from '@/types/database';
import { BorderRadius, Shadows, ThemeColors } from '@/constants/theme';
import { useThemedStyles } from '@/hooks/use-theme';

interface LayersModalProps {
  visible: boolean;
  layers: CanvasLayer[];
  activeLayerId: string;
  strokes: CanvasStroke[];
  onSelectActiveLayer: (layerId: string) => void;
  onAddLayer: () => void;
  onDeleteLayer: (layerId: string) => void;
  onToggleLayerVisibility: (layerId: string) => void;
  onToggleLayerLock: (layerId: string) => void;
  onMoveLayerUp: (layerId: string) => void;
  onMoveLayerDown: (layerId: string) => void;
  onChangeLayerOpacity: (layerId: string, opacity: number) => void;
  onClearLayerStrokes: (layerId: string) => void;
  onClose: () => void;
}

export const LayersModal: React.FC<LayersModalProps> = ({
  visible,
  layers,
  activeLayerId,
  strokes,
  onSelectActiveLayer,
  onAddLayer,
  onDeleteLayer,
  onToggleLayerVisibility,
  onToggleLayerLock,
  onMoveLayerUp,
  onMoveLayerDown,
  onChangeLayerOpacity,
  onClearLayerStrokes,
  onClose,
}) => {
  const styles = useThemedStyles(getStyles);
  // Las capas se muestran en orden visual (la capa superior arriba de la lista)
  const displayLayers = [...layers].reverse();

  const getLayerStrokeCount = (layerId: string) => {
    return strokes.filter((s) => (s.layerId || layers[0]?.id) === layerId).length;
  };

  const confirmDelete = (layer: CanvasLayer) => {
    if (layers.length <= 1) {
      const msg = 'Debe haber al menos una capa en el lienzo';
      if (Platform.OS === 'web') window.alert(msg);
      else Alert.alert('Aviso', msg);
      return;
    }

    const strokeCount = getLayerStrokeCount(layer.id);
    if (strokeCount > 0) {
      const msg = `¿Eliminar "${layer.name}" y sus ${strokeCount} trazo(s)?`;
      if (Platform.OS === 'web') {
        if (window.confirm(msg)) onDeleteLayer(layer.id);
      } else {
        Alert.alert('Eliminar capa', msg, [
          { text: 'Cancelar', style: 'cancel' },
          { text: 'Eliminar', style: 'destructive', onPress: () => onDeleteLayer(layer.id) },
        ]);
      }
    } else {
      onDeleteLayer(layer.id);
    }
  };

  const confirmClear = (layer: CanvasLayer) => {
    const strokeCount = getLayerStrokeCount(layer.id);
    if (strokeCount === 0) return;

    const msg = `¿Borrar todos los trazos de "${layer.name}"?`;
    if (Platform.OS === 'web') {
      if (window.confirm(msg)) onClearLayerStrokes(layer.id);
    } else {
      Alert.alert('Limpiar capa', msg, [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Limpiar', style: 'destructive', onPress: () => onClearLayerStrokes(layer.id) },
      ]);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <TouchableOpacity style={styles.backdropTouchable} activeOpacity={1} onPress={onClose} />

        <View style={styles.card}>
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.titleRow}>
              <Text style={styles.titleIcon}>📑</Text>
              <Text style={styles.title}>Capas de Dibujo</Text>
              <TouchableOpacity style={styles.quickHeaderAddBtn} onPress={onAddLayer} activeOpacity={0.7}>
                <Text style={styles.quickHeaderAddText}>➕ Crear Capa</Text>
              </TouchableOpacity>
            </View>
            <TouchableOpacity style={styles.closeBtn} onPress={onClose} activeOpacity={0.7}>
              <Text style={styles.closeBtnText}>✕</Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.hintText}>
            Dibuja o borra sin afectar las demás capas. La capa superior se dibuja por encima.
          </Text>

          {/* Layers List */}
          <ScrollView style={styles.scrollList} showsVerticalScrollIndicator={false}>
            {displayLayers.map((layer, reverseIndex) => {
              const originalIndex = layers.findIndex((l) => l.id === layer.id);
              const isActive = layer.id === activeLayerId;
              const strokeCount = getLayerStrokeCount(layer.id);
              const isTop = originalIndex === layers.length - 1;
              const isBottom = originalIndex === 0;

              return (
                <View
                  key={layer.id}
                  style={[
                    styles.layerRow,
                    isActive && styles.layerRowActive,
                    !layer.visible && styles.layerRowHidden,
                  ]}
                >
                  {/* Active selector & info */}
                  <TouchableOpacity
                    style={styles.layerMainArea}
                    onPress={() => onSelectActiveLayer(layer.id)}
                    activeOpacity={0.7}
                  >
                    <View style={styles.layerHeaderInfo}>
                      <View style={[styles.activeIndicator, isActive && styles.activeIndicatorSelected]} />
                      <Text style={[styles.layerName, isActive && styles.layerNameActive]}>
                        {layer.name}
                      </Text>
                      {isActive && (
                        <View style={styles.activeTag}>
                          <Text style={styles.activeTagText}>Activa</Text>
                        </View>
                      )}
                      {layer.locked && <Text style={styles.lockBadge}>🔒</Text>}
                    </View>

                    <Text style={styles.layerMeta}>
                      {strokeCount} {strokeCount === 1 ? 'trazo' : 'trazos'} • Opacidad:{' '}
                      {Math.round(layer.opacity * 100)}%
                    </Text>
                  </TouchableOpacity>

                  {/* Opacity quick step */}
                  <View style={styles.opacityControls}>
                    <TouchableOpacity
                      style={styles.opacityStepBtn}
                      onPress={() =>
                        onChangeLayerOpacity(layer.id, Math.max(0.2, Number((layer.opacity - 0.2).toFixed(1))))
                      }
                      disabled={layer.opacity <= 0.2}
                      activeOpacity={0.7}
                    >
                      <Text style={styles.opacityStepText}>-</Text>
                    </TouchableOpacity>
                    <Text style={styles.opacityValueText}>{Math.round(layer.opacity * 100)}%</Text>
                    <TouchableOpacity
                      style={styles.opacityStepBtn}
                      onPress={() =>
                        onChangeLayerOpacity(layer.id, Math.min(1.0, Number((layer.opacity + 0.2).toFixed(1))))
                      }
                      disabled={layer.opacity >= 1.0}
                      activeOpacity={0.7}
                    >
                      <Text style={styles.opacityStepText}>+</Text>
                    </TouchableOpacity>
                  </View>

                  {/* Actions buttons for layer */}
                  <View style={styles.layerActions}>
                    {/* Reorder Up */}
                    <TouchableOpacity
                      style={[styles.iconActionBtn, isTop && styles.iconActionBtnDisabled]}
                      onPress={() => onMoveLayerUp(layer.id)}
                      disabled={isTop}
                      activeOpacity={0.7}
                    >
                      <Text style={styles.actionIcon}>⬆️</Text>
                    </TouchableOpacity>

                    {/* Reorder Down */}
                    <TouchableOpacity
                      style={[styles.iconActionBtn, isBottom && styles.iconActionBtnDisabled]}
                      onPress={() => onMoveLayerDown(layer.id)}
                      disabled={isBottom}
                      activeOpacity={0.7}
                    >
                      <Text style={styles.actionIcon}>⬇️</Text>
                    </TouchableOpacity>

                    {/* Visibility Toggle */}
                    <TouchableOpacity
                      style={[styles.iconActionBtn, !layer.visible && styles.iconActionBtnActive]}
                      onPress={() => onToggleLayerVisibility(layer.id)}
                      activeOpacity={0.7}
                    >
                      <Text style={styles.actionIcon}>{layer.visible ? '👁️' : '🕶️'}</Text>
                    </TouchableOpacity>

                    {/* Lock Toggle */}
                    <TouchableOpacity
                      style={[styles.iconActionBtn, layer.locked && styles.iconActionBtnActive]}
                      onPress={() => onToggleLayerLock(layer.id)}
                      activeOpacity={0.7}
                    >
                      <Text style={styles.actionIcon}>{layer.locked ? '🔒' : '🔓'}</Text>
                    </TouchableOpacity>

                    {/* Clear layer strokes */}
                    <TouchableOpacity
                      style={[styles.iconActionBtn, strokeCount === 0 && styles.iconActionBtnDisabled]}
                      onPress={() => confirmClear(layer)}
                      disabled={strokeCount === 0}
                      activeOpacity={0.7}
                    >
                      <Text style={styles.actionIcon}>🧹</Text>
                    </TouchableOpacity>

                    {/* Delete layer */}
                    <TouchableOpacity
                      style={[styles.iconActionBtn, styles.deleteBtn, layers.length <= 1 && styles.iconActionBtnDisabled]}
                      onPress={() => confirmDelete(layer)}
                      disabled={layers.length <= 1}
                      activeOpacity={0.7}
                    >
                      <Text style={styles.actionIcon}>🗑️</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })}
          </ScrollView>

          {/* Footer Controls */}
          <View style={styles.footer}>
            <TouchableOpacity style={styles.addLayerBtn} onPress={onAddLayer} activeOpacity={0.7}>
              <Text style={styles.addLayerIcon}>➕</Text>
              <Text style={styles.addLayerText}>Nueva Capa</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.doneBtn} onPress={onClose} activeOpacity={0.7}>
              <Text style={styles.doneBtnText}>Listo</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const getStyles = (colors: ThemeColors, isDark: boolean) =>
  StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: colors.backdrop,
    justifyContent: 'center' as const,
    alignItems: 'center' as const,
    padding: 18,
  },
  backdropTouchable: {
    ...StyleSheet.absoluteFill,
  },
  card: {
    width: '100%',
    maxWidth: 420,
    maxHeight: '82%',
    backgroundColor: colors.card,
    borderRadius: BorderRadius.xxl,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    padding: 20,
    gap: 14,
    ...Shadows.medium,
  },
  header: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
  },
  titleRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 8,
  },
  titleIcon: {
    fontSize: 20,
  },
  title: {
    fontSize: 18,
    fontWeight: '700' as const,
    color: colors.text,
    letterSpacing: -0.3,
  },
  quickHeaderAddBtn: {
    backgroundColor: isDark ? '#2D1B36' : '#F3E8FF',
    borderWidth: 1,
    borderColor: colors.secondary,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  quickHeaderAddText: {
    color: isDark ? '#D8B4FE' : '#7C3AED',
    fontSize: 11,
    fontWeight: '700' as const,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.backgroundElement,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  closeBtnText: {
    color: colors.textSecondary,
    fontSize: 14,
    fontWeight: '700' as const,
  },
  hintText: {
    color: colors.textMuted,
    fontSize: 12,
    lineHeight: 16,
  },
  scrollList: {
    maxHeight: 320,
  },
  layerRow: {
    backgroundColor: colors.surface,
    borderRadius: BorderRadius.lg,
    borderWidth: 1.5,
    borderColor: colors.border,
    padding: 12,
    marginBottom: 10,
    gap: 10,
  },
  layerRowActive: {
    borderColor: colors.primary,
    backgroundColor: isDark ? '#241624' : '#FFE8EE',
    ...Shadows.subtle,
  },
  layerRowHidden: {
    opacity: 0.55,
  },
  layerMainArea: {
    gap: 4,
  },
  layerHeaderInfo: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 8,
  },
  activeIndicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.textMuted,
  },
  activeIndicatorSelected: {
    backgroundColor: colors.primary,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.9,
    shadowRadius: 6,
  },
  layerName: {
    fontSize: 15,
    fontWeight: '600' as const,
    color: colors.text,
  },
  layerNameActive: {
    color: colors.primary,
    fontWeight: '700' as const,
  },
  activeTag: {
    backgroundColor: colors.primary,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  activeTagText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700' as const,
  },
  lockBadge: {
    fontSize: 12,
  },
  layerMeta: {
    fontSize: 12,
    color: colors.textMuted,
    marginLeft: 16,
  },
  opacityControls: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    backgroundColor: colors.background,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
    alignSelf: 'flex-start' as const,
    gap: 8,
    marginLeft: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  opacityStepBtn: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.surface,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  opacityStepText: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '700' as const,
    lineHeight: 16,
  },
  opacityValueText: {
    color: colors.text,
    fontSize: 11,
    fontWeight: '600' as const,
    minWidth: 32,
    textAlign: 'center' as const,
  },
  layerActions: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'flex-end' as const,
    gap: 6,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: 8,
  },
  iconActionBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  iconActionBtnActive: {
    backgroundColor: isDark ? '#3D2235' : '#FCE7F3',
    borderWidth: 1,
    borderColor: colors.primary,
  },
  iconActionBtnDisabled: {
    opacity: 0.3,
  },
  deleteBtn: {
    backgroundColor: isDark ? '#301822' : '#FEE2E2',
    borderColor: isDark ? '#5C1D2A' : '#FECACA',
  },
  actionIcon: {
    fontSize: 14,
  },
  footer: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 10,
    marginTop: 4,
  },
  addLayerBtn: {
    flex: 1,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    backgroundColor: isDark ? '#261F33' : '#F3E8FF',
    borderWidth: 1,
    borderColor: colors.secondary,
    paddingVertical: 12,
    borderRadius: BorderRadius.lg,
    gap: 6,
  },
  addLayerIcon: {
    fontSize: 14,
  },
  addLayerText: {
    color: isDark ? '#D8B4FE' : '#7C3AED',
    fontSize: 14,
    fontWeight: '700' as const,
  },
  doneBtn: {
    backgroundColor: colors.primary,
    paddingVertical: 12,
    paddingHorizontal: 22,
    borderRadius: BorderRadius.lg,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    ...Shadows.glow(colors.primary),
  },
  doneBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700' as const,
  },
});
