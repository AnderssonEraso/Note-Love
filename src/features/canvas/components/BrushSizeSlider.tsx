import React, { useRef, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  PanResponder,
  GestureResponderEvent,
  PanResponderGestureState,
  TouchableOpacity,
  Platform,
} from 'react-native';
import { BrushType } from '@/types/database';

interface BrushSizeSliderProps {
  currentSize: number;
  onSizeChange: (size: number) => void;
  currentColor: string;
  brushType: BrushType;
  isEraser: boolean;
  minSize?: number;
  maxSize?: number;
}

const PRESETS = [
  { label: 'Fino', size: 3 },
  { label: 'Normal', size: 7 },
  { label: 'Medio', size: 14 },
  { label: 'Grueso', size: 24 },
  { label: 'Max', size: 38 },
];

export const BrushSizeSlider: React.FC<BrushSizeSliderProps> = ({
  currentSize,
  onSizeChange,
  currentColor,
  brushType,
  isEraser,
  minSize = 2,
  maxSize = 40,
}) => {
  const [trackWidth, setTrackWidth] = useState<number>(200);
  const trackRef = useRef<View>(null);

  // Calcula la posición porcentual (0 a 1) según el tamaño actual
  const progress = Math.max(0, Math.min(1, (currentSize - minSize) / (maxSize - minSize)));

  const updateSizeFromEvent = useCallback(
    (evt: GestureResponderEvent) => {
      if (trackWidth <= 0) return;
      const nativeEvt = evt.nativeEvent as any;
      let x = evt.nativeEvent.locationX;

      if (Platform.OS === 'web' && trackRef.current) {
        const node = trackRef.current as any;
        if (node && typeof node.getBoundingClientRect === 'function') {
          const rect = node.getBoundingClientRect();
          const clientX =
            nativeEvt.clientX ??
            (nativeEvt.touches && nativeEvt.touches[0] ? nativeEvt.touches[0].clientX : nativeEvt.pageX);
          if (typeof clientX === 'number') {
            x = clientX - rect.left;
          }
        }
      }

      const clampedX = Math.max(0, Math.min(trackWidth, x));
      const ratio = clampedX / trackWidth;
      const newSize = Math.round(minSize + ratio * (maxSize - minSize));
      onSizeChange(Math.max(minSize, Math.min(maxSize, newSize)));
    },
    [trackWidth, minSize, maxSize, onSizeChange]
  );

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onShouldBlockNativeResponder: () => true,
      onPanResponderGrant: (evt: GestureResponderEvent) => {
        updateSizeFromEvent(evt);
      },
      onPanResponderMove: (evt: GestureResponderEvent, _gestureState: PanResponderGestureState) => {
        updateSizeFromEvent(evt);
      },
    })
  ).current;

  // Renderiza el color y efecto en la vista previa de la bolita
  const previewColor = isEraser ? '#FFFFFF' : currentColor;
  const isNeon = brushType === 'glow' && !isEraser;
  const isHighlighter = brushType === 'highlighter' && !isEraser;
  const previewOpacity = isHighlighter ? 0.45 : isEraser ? 0.85 : 1;

  return (
    <View style={styles.container}>
      {/* Cabecera con Bolita de Vista Previa Dinámica y Etiqueta de Grosor */}
      <View style={styles.headerRow}>
        <View style={styles.labelGroup}>
          <Text style={styles.headerTitle}>Grosor de trazo</Text>
          <Text style={styles.pixelBadge}>{currentSize} px</Text>
        </View>

        {/* Esfera / Bolita Visual de Vista Previa en Tiempo Real */}
        <View style={styles.previewContainer}>
          <View
            style={[
              styles.previewSphere,
              {
                width: Math.max(currentSize, 6),
                height: Math.max(currentSize, 6),
                borderRadius: Math.max(currentSize / 2, 3),
                backgroundColor: previewColor,
                opacity: previewOpacity,
                shadowColor: isNeon ? currentColor : '#000',
                shadowOpacity: isNeon ? 0.9 : 0.25,
                shadowRadius: isNeon ? 10 : 3,
                elevation: isNeon ? 6 : 2,
              },
            ]}
          />
        </View>
      </View>

      {/* Pista Interactiva de Volumen con Bolita Deslizante */}
      <View
        ref={trackRef}
        style={styles.trackTouchArea}
        onLayout={(e) => setTrackWidth(e.nativeEvent.layout.width)}
        {...panResponder.panHandlers}
      >
        {/* Fondo de la pista con gradiente visual de delgado a grueso */}
        <View style={styles.trackBackground} pointerEvents="none">
          {/* Barra de progreso rellena */}
          <View
            style={[
              styles.trackFill,
              {
                width: `${progress * 100}%`,
                backgroundColor: isEraser ? '#94A3B8' : currentColor,
              },
            ]}
          />
        </View>

        {/* La "Bolita" / Knob Interactivo Deslizante */}
        <View
          pointerEvents="none"
          style={[
            styles.knobThumb,
            {
              left: Math.max(0, Math.min(trackWidth - 26, progress * trackWidth - 13)),
              borderColor: isEraser ? '#CBD5E1' : currentColor,
              shadowColor: isEraser ? '#FFFFFF' : currentColor,
            },
          ]}
        >
          {/* Núcleo de la bolita */}
          <View
            style={[
              styles.knobCore,
              {
                backgroundColor: isEraser ? '#FFFFFF' : currentColor,
              },
            ]}
          />
        </View>
      </View>

      {/* Presets Rápidos de Acceso Directo */}
      <View style={styles.presetsRow}>
        {PRESETS.map((preset) => {
          const isSelected = Math.abs(currentSize - preset.size) <= 1;
          return (
            <TouchableOpacity
              key={preset.label}
              style={[styles.presetChip, isSelected && styles.presetChipActive]}
              onPress={() => onSizeChange(preset.size)}
            >
              <View
                style={[
                  styles.presetDot,
                  {
                    width: Math.min(preset.size / 2 + 2, 10),
                    height: Math.min(preset.size / 2 + 2, 10),
                    borderRadius: 5,
                    backgroundColor: isSelected ? '#FFFFFF' : '#71717A',
                  },
                ]}
              />
              <Text style={[styles.presetText, isSelected && styles.presetTextActive]}>
                {preset.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#16161D',
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: '#262633',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  labelGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerTitle: {
    color: '#A1A1AA',
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.2,
  },
  pixelBadge: {
    backgroundColor: '#272736',
    color: '#F472B6',
    fontSize: 11,
    fontWeight: '700',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#3F3F54',
  },
  previewContainer: {
    width: 44,
    height: 38,
    borderRadius: 10,
    backgroundColor: '#0F0F14',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#262633',
    overflow: 'hidden',
  },
  previewSphere: {
    // El tamaño y color se inyectan dinámicamente
  },
  trackTouchArea: {
    height: 36,
    justifyContent: 'center',
    position: 'relative',
  },
  trackBackground: {
    height: 8,
    borderRadius: 4,
    backgroundColor: '#22222E',
    overflow: 'hidden',
    position: 'relative',
    borderWidth: 1,
    borderColor: '#2E2E3E',
  },
  trackFill: {
    height: '100%',
    borderRadius: 4,
    opacity: 0.9,
  },
  knobThumb: {
    position: 'absolute',
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#1E1E28',
    borderWidth: 2.5,
    alignItems: 'center',
    justifyContent: 'center',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.5,
    shadowRadius: 5,
    elevation: 5,
  },
  knobCore: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  presetsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 4,
    paddingTop: 4,
    borderTopWidth: 1,
    borderTopColor: '#1E1E28',
  },
  presetChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: '#1A1A24',
  },
  presetChipActive: {
    backgroundColor: '#FF2E63',
  },
  presetDot: {
    alignSelf: 'center',
  },
  presetText: {
    color: '#A1A1AA',
    fontSize: 10,
    fontWeight: '600',
  },
  presetTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
});
