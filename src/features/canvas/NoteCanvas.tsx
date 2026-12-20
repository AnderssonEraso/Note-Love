import React, { useState, useRef, useCallback } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  Text,
  PanResponder,
  GestureResponderEvent,
  PanResponderGestureState,
  ScrollView,
  ActivityIndicator,
  Alert,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, Mask, Rect, G, Path } from 'react-native-svg';
import { Image } from 'expo-image';
import { BrushType, CanvasLayer, CanvasPoint, CanvasStroke } from '@/types/database';
import {
  shouldAddPoint,
  buildBezierPath,
  exportToSvgDocument,
} from './utils/strokeSmoother';
import { CanvasToolsBar } from './components/CanvasToolsBar';
import { CanvasStrokeRenderer } from './components/CanvasStrokeRenderer';
import { BrushSizeModal } from './components/BrushSizeModal';
import { PaintColorPickerModal } from './components/PaintColorPickerModal';
import { LayersModal } from './components/LayersModal';
import {
  PhotoImagePickerModal,
  CanvasBackgroundImage,
} from './components/PhotoImagePickerModal';
import { ThemeColors } from '@/constants/theme';
import { useThemedStyles } from '@/hooks/use-theme';
import { useAppTheme } from '@/context/ThemeContext';

interface NoteCanvasProps {
  onSave: (payload: {
    base64Png: string;
    vectorData: any;
    backgroundImageUrl?: string | null;
  }) => Promise<void>;
  onCancel?: () => void;
  isSaving?: boolean;
}

const QUICK_PALETTE = [
  '#FF2E63', // Neon Love Rose
  '#FF6584', // Pastel Rose
  '#A855F7', // Electric Violet
  '#EC4899', // Hot Pink
  '#F43F5E', // Ruby Red
  '#F59E0B', // Amber Glow
  '#10B981', // Emerald Mint
  '#38BDF8', // Cyan Sky
  '#818CF8', // Lavender Indigo
  '#111827', // Ink Black
  '#FFFFFF', // Snow White
];

const BG_THEMES_LIGHT = [
  { name: 'Blanco', color: '#FFFFFF', border: '#E5E7EB' },
  { name: 'Papiro', color: '#FFF9F2', border: '#E2D5C3' },
  { name: 'Romance', color: '#FFF0F5', border: '#FBCFE8' },
  { name: 'Cielo', color: '#F0F9FF', border: '#BAE6FD' },
  { name: 'Menta', color: '#F0FDF4', border: '#BBF7D0' },
  { name: 'Noche', color: '#0B0B0F', border: '#232330' },
];

const BG_THEMES_DARK = [
  { name: 'Noche', color: '#0B0B0F', border: '#232330' },
  { name: 'Romance', color: '#1A0C18', border: '#4A1D36' },
  { name: 'Papiro', color: '#FFF9F2', border: '#E2D5C3' },
  { name: 'Cielo', color: '#081426', border: '#1A3355' },
  { name: 'Vino', color: '#200A14', border: '#5C1D38' },
  { name: 'Menta', color: '#091A14', border: '#174033' },
];

export const NoteCanvas: React.FC<NoteCanvasProps> = ({ onSave, onCancel, isSaving = false }) => {
  const insets = useSafeAreaInsets();
  const { isDark } = useAppTheme();
  const styles = useThemedStyles(getStyles);
  const bgThemes = isDark ? BG_THEMES_DARK : BG_THEMES_LIGHT;

  // Capas del Lienzo
  const [layers, setLayers] = useState<CanvasLayer[]>([
    { id: 'layer_1', name: 'Capa 1', visible: true, opacity: 1 },
  ]);
  const [activeLayerId, setActiveLayerId] = useState<string>('layer_1');

  const [strokes, setStrokes] = useState<CanvasStroke[]>([]);
  const [undoStack, setUndoStack] = useState<CanvasStroke[][]>([]);
  const [redoStack, setRedoStack] = useState<CanvasStroke[][]>([]);
  const [currentColor, setCurrentColor] = useState<string>(QUICK_PALETTE[0]);
  const [currentSize, setCurrentSize] = useState<number>(7);
  const [brushType, setBrushType] = useState<BrushType>('pen');
  const [isEraser, setIsEraser] = useState<boolean>(false);
  const [backgroundColor, setBackgroundColor] = useState<string>(() =>
    isDark ? '#0B0B0F' : '#FFFFFF'
  );

  // Modales y paneles desplegables
  const [isBgPickerOpen, setIsBgPickerOpen] = useState<boolean>(false);
  const [isSizeModalOpen, setIsSizeModalOpen] = useState<boolean>(false);
  const [isColorModalOpen, setIsColorModalOpen] = useState<boolean>(false);
  const [isLayersModalOpen, setIsLayersModalOpen] = useState<boolean>(false);
  const [isPhotoModalOpen, setIsPhotoModalOpen] = useState<boolean>(false);
  const [backgroundImage, setBackgroundImage] = useState<CanvasBackgroundImage | null>(null);

  const canvasContainerRef = useRef<View>(null);
  const currentStrokePoints = useRef<CanvasPoint[]>([]);
  const [activePoints, setActivePoints] = useState<CanvasPoint[]>([]);
  const canvasSizeRef = useRef<{ width: number; height: number }>({ width: 360, height: 460 });

  // Dynamic refs para garantizar que el PanResponder siempre lea los valores en vivo
  const brushTypeRef = useRef<BrushType>(brushType);
  brushTypeRef.current = brushType;

  const currentColorRef = useRef<string>(currentColor);
  currentColorRef.current = currentColor;

  const currentSizeRef = useRef<number>(currentSize);
  currentSizeRef.current = currentSize;

  const isEraserRef = useRef<boolean>(isEraser);
  isEraserRef.current = isEraser;

  const backgroundColorRef = useRef<string>(backgroundColor);
  backgroundColorRef.current = backgroundColor;

  const strokesRef = useRef<CanvasStroke[]>(strokes);
  strokesRef.current = strokes;

  const layersRef = useRef<CanvasLayer[]>(layers);
  layersRef.current = layers;

  const activeLayerIdRef = useRef<string>(activeLayerId);
  activeLayerIdRef.current = activeLayerId;

  // Obtiene coordenadas precisas relativas al lienzo en Web y Móvil
  const getPointFromEvent = (evt: GestureResponderEvent): CanvasPoint => {
    const nativeEvt = evt.nativeEvent as any;
    if (Platform.OS === 'web' && canvasContainerRef.current) {
      const node = canvasContainerRef.current as any;
      if (node && typeof node.getBoundingClientRect === 'function') {
        const rect = node.getBoundingClientRect();
        const clientX =
          nativeEvt.clientX ??
          (nativeEvt.touches && nativeEvt.touches[0] ? nativeEvt.touches[0].clientX : nativeEvt.pageX);
        const clientY =
          nativeEvt.clientY ??
          (nativeEvt.touches && nativeEvt.touches[0] ? nativeEvt.touches[0].clientY : nativeEvt.pageY);

        if (typeof clientX === 'number' && typeof clientY === 'number') {
          return {
            x: Math.max(0, Math.min(clientX - rect.left, rect.width)),
            y: Math.max(0, Math.min(clientY - rect.top, rect.height)),
          };
        }
      }
    }
    return {
      x: evt.nativeEvent.locationX,
      y: evt.nativeEvent.locationY,
    };
  };

  const finishCurrentStroke = () => {
    const currentActiveLayer = layersRef.current.find(
      (l) => l.id === activeLayerIdRef.current
    );
    if (currentActiveLayer?.locked || (currentActiveLayer && !currentActiveLayer.visible)) {
      currentStrokePoints.current = [];
      setActivePoints([]);
      return;
    }

    const pts = currentStrokePoints.current;
    if (pts.length > 0) {
      const type = isEraserRef.current ? 'eraser' : brushTypeRef.current;
      const col = isEraserRef.current ? '#000000' : currentColorRef.current;
      const sz = isEraserRef.current
        ? Math.max(currentSizeRef.current * 2.2, 18)
        : currentSizeRef.current;

      const strokeOpacity =
        type === 'highlighter' ? 0.38 : type === 'brush' ? 0.8 : 1.0;

      const newStroke: CanvasStroke = {
        id: `${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
        points: [...pts],
        color: col,
        size: sz,
        isEraser: isEraserRef.current,
        opacity: strokeOpacity,
        brushType: type,
        layerId: activeLayerIdRef.current,
      };

      setUndoStack((prev) => [...prev, strokesRef.current]);
      setRedoStack([]);
      setStrokes((prev) => [...prev, newStroke]);
      currentStrokePoints.current = [];
      setActivePoints([]);
    }
  };

  // PanResponder con filtrado de micro-temblores y respuesta táctil inmediata
  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onShouldBlockNativeResponder: () => true,
      onPanResponderGrant: (evt: GestureResponderEvent) => {
        const currentActiveLayer = layersRef.current.find(
          (l) => l.id === activeLayerIdRef.current
        );

        if (currentActiveLayer?.locked) {
          const msg = 'La capa activa está bloqueada. Desbloquéala en el menú de capas.';
          if (Platform.OS === 'web') window.alert(msg);
          else Alert.alert('Capa Bloqueada', msg);
          return;
        }

        if (currentActiveLayer && !currentActiveLayer.visible) {
          const msg = 'La capa activa está oculta. Activa su visibilidad para dibujar.';
          if (Platform.OS === 'web') window.alert(msg);
          else Alert.alert('Capa Oculta', msg);
          return;
        }

        const initialPoint = getPointFromEvent(evt);
        currentStrokePoints.current = [initialPoint];
        setActivePoints([initialPoint]);
      },
      onPanResponderMove: (evt: GestureResponderEvent, _gestureState: PanResponderGestureState) => {
        const currentActiveLayer = layersRef.current.find(
          (l) => l.id === activeLayerIdRef.current
        );
        if (currentActiveLayer?.locked || (currentActiveLayer && !currentActiveLayer.visible)) {
          return;
        }

        const pts = currentStrokePoints.current;
        const lastPt = pts.length > 0 ? pts[pts.length - 1] : undefined;
        const newPt = getPointFromEvent(evt);

        if (shouldAddPoint(lastPt, newPt, 2.0)) {
          pts.push(newPt);
          setActivePoints([...pts]);
        }
      },
      onPanResponderRelease: () => {
        finishCurrentStroke();
      },
      onPanResponderTerminate: () => {
        finishCurrentStroke();
      },
    })
  ).current;

  // Manejo y Creación de Capas
  const handleAddLayer = () => {
    const newId = `layer_${Date.now()}`;
    const nextNum = layers.length + 1;
    const newLayer: CanvasLayer = {
      id: newId,
      name: `Capa ${nextNum}`,
      visible: true,
      opacity: 1,
    };
    setLayers((prev) => [...prev, newLayer]);
    setActiveLayerId(newId);
  };

  const handleDeleteLayer = (layerId: string) => {
    if (layers.length <= 1) return;
    setUndoStack((prev) => [...prev, strokesRef.current]);
    setRedoStack([]);
    setStrokes((prev) => prev.filter((s) => (s.layerId || layers[0]?.id) !== layerId));

    const remaining = layers.filter((l) => l.id !== layerId);
    setLayers(remaining);
    if (activeLayerId === layerId) {
      setActiveLayerId(remaining[remaining.length - 1].id);
    }
  };

  const handleToggleLayerVisibility = (layerId: string) => {
    setLayers((prev) =>
      prev.map((l) => (l.id === layerId ? { ...l, visible: !l.visible } : l))
    );
  };

  const handleToggleLayerLock = (layerId: string) => {
    setLayers((prev) =>
      prev.map((l) => (l.id === layerId ? { ...l, locked: !l.locked } : l))
    );
  };

  const handleMoveLayerUp = (layerId: string) => {
    const idx = layers.findIndex((l) => l.id === layerId);
    if (idx < layers.length - 1) {
      const copy = [...layers];
      const temp = copy[idx];
      copy[idx] = copy[idx + 1];
      copy[idx + 1] = temp;
      setLayers(copy);
    }
  };

  const handleMoveLayerDown = (layerId: string) => {
    const idx = layers.findIndex((l) => l.id === layerId);
    if (idx > 0) {
      const copy = [...layers];
      const temp = copy[idx];
      copy[idx] = copy[idx - 1];
      copy[idx - 1] = temp;
      setLayers(copy);
    }
  };

  const handleChangeLayerOpacity = (layerId: string, opacity: number) => {
    setLayers((prev) =>
      prev.map((l) => (l.id === layerId ? { ...l, opacity } : l))
    );
  };

  const handleClearLayerStrokes = (layerId: string) => {
    setUndoStack((prev) => [...prev, strokesRef.current]);
    setRedoStack([]);
    setStrokes((prev) => prev.filter((s) => (s.layerId || layers[0]?.id) !== layerId));
  };

  const handleUndo = () => {
    if (strokes.length === 0) return;
    const previous = strokes[strokes.length - 1];
    setRedoStack((prev) => [...prev, [previous]]);
    setStrokes((prev) => prev.slice(0, -1));
  };

  const handleRedo = () => {
    if (redoStack.length === 0) return;
    const nextStrokes = redoStack[redoStack.length - 1];
    setRedoStack((prev) => prev.slice(0, -1));
    setStrokes((prev) => [...prev, ...nextStrokes]);
  };

  const handleClear = () => {
    if (strokes.length === 0) return;
    setUndoStack((prev) => [...prev, strokes]);
    setRedoStack([]);
    setStrokes([]);
  };

  const handleSend = async () => {
    if (strokes.length === 0 && !backgroundImage) {
      const msg = 'Dibuja algo o agrega una foto antes de enviar tu nota de amor 💕';
      if (Platform.OS === 'web') window.alert(msg);
      else Alert.alert('Lienzo vacío', msg);
      return;
    }

    const { width, height } = canvasSizeRef.current;
    const svgString = exportToSvgDocument(
      strokes,
      width,
      height,
      backgroundColor,
      layers,
      backgroundImage
    );
    const base64Data =
      typeof btoa !== 'undefined'
        ? `data:image/svg+xml;base64,${btoa(unescape(encodeURIComponent(svgString)))}`
        : `data:image/svg+xml;utf8,${encodeURIComponent(svgString)}`;

    const vectorPayload = {
      strokes,
      layers,
      backgroundColor,
      backgroundImage: backgroundImage
        ? {
            uri: backgroundImage.uri,
            opacity: backgroundImage.opacity ?? 1,
          }
        : null,
      dimensions: canvasSizeRef.current,
      version: 2,
      createdAt: new Date().toISOString(),
    };

    await onSave({
      base64Png: base64Data,
      vectorData: vectorPayload,
      backgroundImageUrl: backgroundImage?.uri || null,
    });
  };

  // Trazo activo durante el arrastre con el dedo
  const activeStroke: CanvasStroke | null =
    activePoints.length > 0
      ? {
        id: 'active_current_stroke',
        points: activePoints,
        color: isEraser ? '#000000' : currentColor,
        size: isEraser ? Math.max(currentSize * 2.2, 18) : currentSize,
        isEraser,
        opacity:
          isEraser
            ? 1
            : brushType === 'highlighter'
              ? 0.38
              : brushType === 'brush'
                ? 0.8
                : 1,
        brushType: isEraser ? 'eraser' : brushType,
        layerId: activeLayerId,
      }
      : null;

  const topPadding = Math.max(insets.top + 8, Platform.OS === 'android' ? 36 : 48);
  const activeLayer = layers.find((l) => l.id === activeLayerId) || layers[0];
  const defaultLayerId = layers[0]?.id || 'layer_1';

  return (
    <View style={styles.container}>
      {/* 1. Barra Superior con Deshacer, Rehacer y Enviar */}
      <View style={[styles.topBar, { paddingTop: topPadding }]}>
        {onCancel && (
          <TouchableOpacity style={styles.cancelBtn} onPress={onCancel} activeOpacity={0.7}>
            <Text style={styles.cancelBtnText}>✕ Cancelar</Text>
          </TouchableOpacity>
        )}

        <View style={styles.historyGroup}>
          <TouchableOpacity
            style={[styles.actionBtn, strokes.length === 0 && styles.disabledBtn]}
            onPress={handleUndo}
            disabled={strokes.length === 0}
            activeOpacity={0.7}
          >
            <Text style={styles.actionBtnText}>↩ Deshacer</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionBtn, redoStack.length === 0 && styles.disabledBtn]}
            onPress={handleRedo}
            disabled={redoStack.length === 0}
            activeOpacity={0.7}
          >
            <Text style={styles.actionBtnText}>↪ Rehacer</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionBtn, strokes.length === 0 && styles.disabledBtn]}
            onPress={handleClear}
            disabled={strokes.length === 0}
            activeOpacity={0.7}
          >
            <Text style={styles.actionBtnText}>🗑</Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          style={[styles.sendBtn, isSaving && styles.disabledBtn]}
          onPress={handleSend}
          disabled={isSaving}
          activeOpacity={0.7}
        >
          {isSaving ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <Text style={styles.sendBtnText}>Enviar 💕</Text>
          )}
        </TouchableOpacity>
      </View>

      {/* 2. Área del Lienzo Interactivo con Máximo Espacio Central */}
      <View
        ref={canvasContainerRef}
        style={[styles.canvasFrame, { backgroundColor }]}
        onLayout={(e) => {
          canvasSizeRef.current = {
            width: e.nativeEvent.layout.width,
            height: e.nativeEvent.layout.height,
          };
        }}
        {...panResponder.panHandlers}
      >
        {/* Renderizado de foto de fondo si está presente */}
        {backgroundImage && (
          <Image
            source={{ uri: backgroundImage.uri }}
            style={[
              StyleSheet.absoluteFill,
              { opacity: backgroundImage.opacity ?? 1.0, pointerEvents: 'none' },
            ]}
            contentFit="cover"
          />
        )}

        {/* Indicador flotante cuando hay foto activa */}
        {backgroundImage && (
          <View style={styles.photoBannerFloating}>
            <TouchableOpacity
              style={styles.photoBannerPill}
              onPress={() => setIsPhotoModalOpen(true)}
              activeOpacity={0.8}
            >
              <Text style={styles.photoBannerIcon}>📷</Text>
              <Text style={styles.photoBannerText}>
                Foto ({Math.round((backgroundImage.opacity ?? 1) * 100)}%)
              </Text>
              <Text style={styles.photoBannerEdit}>Ajustar ⚙️</Text>
            </TouchableOpacity>
          </View>
        )}

        <Svg style={StyleSheet.absoluteFill} pointerEvents="none">
          {/* Definiciones de máscaras por capa para borrado aislado */}
          <Defs>
            {layers.map((layer) => {
              if (!layer.visible) return null;
              const layerErasers = strokes.filter(
                (s) => (s.layerId || defaultLayerId) === layer.id && s.isEraser
              );
              const isLayerActive = activeLayerId === layer.id;
              const activeEraser =
                isLayerActive && activeStroke && activeStroke.isEraser ? activeStroke : null;

              if (layerErasers.length === 0 && !activeEraser) return null;

              return (
                <Mask key={`mask_${layer.id}`} id={`mask_${layer.id}`}>
                  <Rect width="100%" height="100%" fill="white" />
                  {layerErasers.map((er) => {
                    const pathD = buildBezierPath(er.points);
                    if (!pathD) return null;
                    return (
                      <Path
                        key={er.id}
                        d={pathD}
                        stroke="black"
                        strokeWidth={er.size}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        fill="none"
                      />
                    );
                  })}
                  {activeEraser && (
                    <Path
                      d={buildBezierPath(activeEraser.points)}
                      stroke="black"
                      strokeWidth={activeEraser.size}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      fill="none"
                    />
                  )}
                </Mask>
              );
            })}
          </Defs>

          {/* Renderizado de capas en orden de apilamiento */}
          {layers.map((layer) => {
            if (!layer.visible) return null;

            const layerStrokes = strokes.filter(
              (s) => (s.layerId || defaultLayerId) === layer.id && !s.isEraser
            );
            const isLayerActive = activeLayerId === layer.id;
            const activeDrawStroke =
              isLayerActive && activeStroke && !activeStroke.isEraser ? activeStroke : null;

            const hasErasers =
              strokes.some((s) => (s.layerId || defaultLayerId) === layer.id && s.isEraser) ||
              (isLayerActive && activeStroke && activeStroke.isEraser);

            return (
              <G
                key={layer.id}
                opacity={layer.opacity}
                mask={hasErasers ? `url(#mask_${layer.id})` : undefined}
              >
                {layerStrokes.map((s) => (
                  <CanvasStrokeRenderer key={s.id} stroke={s} />
                ))}
                {activeDrawStroke && <CanvasStrokeRenderer stroke={activeDrawStroke} />}
              </G>
            );
          })}
        </Svg>
      </View>

      {/* 3. Panel Desplegable de Fondos de Lienzo */}
      {isBgPickerOpen && (
        <View style={styles.bgPickerDrawer}>
          <Text style={styles.bgPickerTitle}>Elige el fondo de tu lienzo:</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bgScroll}>
            {bgThemes.map((theme) => {
              const isLightBg =
                theme.color === '#FFFFFF' ||
                theme.color === '#FFF9F2' ||
                theme.color === '#FFF0F5' ||
                theme.color === '#F0F9FF' ||
                theme.color === '#F0FDF4';
              return (
                <TouchableOpacity
                  key={theme.name}
                  style={[
                    styles.bgCard,
                    { backgroundColor: theme.color, borderColor: theme.border },
                    backgroundColor.toUpperCase() === theme.color.toUpperCase() && styles.bgCardSelected,
                  ]}
                  onPress={() => {
                    setBackgroundColor(theme.color);
                    setIsBgPickerOpen(false);
                  }}
                >
                  <Text
                    style={[
                      styles.bgCardName,
                      { color: isLightBg ? '#1E1B4B' : '#F1F1F5' },
                    ]}
                  >
                    {theme.name}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      )}

      {/* 4. CONTROLES INFERIORES: Barra de Creación Rápida de Capas + Opciones de Trazo + Paleta */}
      <View style={[styles.bottomMasterContainer, { paddingBottom: Math.max(insets.bottom + 6, 12) }]}>

        {/* Fila A: Barra Rápida de Creación y Selección de Capas */}
        <View style={styles.quickLayersBar}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.quickLayersScroll}>
            {/* Botón directo para CREAR CAPA */}
            <TouchableOpacity style={styles.quickAddLayerBtn} onPress={handleAddLayer} activeOpacity={0.7}>
              <Text style={styles.quickAddLayerIcon}>➕</Text>
              <Text style={styles.quickAddLayerText}>Nueva Capa</Text>
            </TouchableOpacity>

            {/* Chips de selección rápida de capa */}
            {layers.map((l) => {
              const isActive = l.id === activeLayerId;
              const strokeCount = strokes.filter((s) => (s.layerId || defaultLayerId) === l.id).length;

              return (
                <TouchableOpacity
                  key={l.id}
                  style={[styles.layerChip, isActive && styles.layerChipActive, !l.visible && styles.layerChipHidden]}
                  onPress={() => setActiveLayerId(l.id)}
                  activeOpacity={0.7}
                >
                  <View style={[styles.layerChipDot, isActive && styles.layerChipDotActive]} />
                  <Text style={[styles.layerChipText, isActive && styles.layerChipTextActive]}>{l.name}</Text>
                  {strokeCount > 0 && <Text style={styles.layerChipCount}>({strokeCount})</Text>}
                  {l.locked && <Text style={styles.layerChipLock}>🔒</Text>}
                </TouchableOpacity>
              );
            })}

            {/* Botón para abrir el Gestor Completo de Capas */}
            <TouchableOpacity
              style={styles.manageLayersBtn}
              onPress={() => setIsLayersModalOpen(true)}
              activeOpacity={0.7}
            >
              <Text style={styles.manageLayersText}>⚙️ Capas</Text>
            </TouchableOpacity>
          </ScrollView>
        </View>

        {/* Fila B: Opciones de Trazo y Pinceles (UBICADAS ABAJO) */}
        <CanvasToolsBar
          selectedBrush={brushType}
          onSelectBrush={(brush) => {
            setBrushType(brush);
            setIsBgPickerOpen(false);
          }}
          isEraser={isEraser}
          onToggleEraser={(active) => {
            setIsEraser(active);
            setIsBgPickerOpen(false);
          }}
          isBgPickerOpen={isBgPickerOpen}
          onToggleBgPicker={() => setIsBgPickerOpen(!isBgPickerOpen)}
          onOpenPhotoModal={() => setIsPhotoModalOpen(true)}
          hasBackgroundImage={Boolean(backgroundImage)}
          onOpenSizeModal={() => setIsSizeModalOpen(true)}
          onOpenColorModal={() => setIsColorModalOpen(true)}
          onOpenLayersModal={() => setIsLayersModalOpen(true)}
          isLayersOpen={isLayersModalOpen}
          activeLayerName={activeLayer?.name}
          layersCount={layers.length}
          activeColor={currentColor}
          currentSize={currentSize}
        />

        {/* Fila C: Paleta Rápida de Colores */}
        {!isEraser && (
          <View style={styles.bottomPaletteWrapper}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.paletteContainer}
            >
              {/* Botón de Paleta Paint */}
              <TouchableOpacity
                style={styles.paintPaletteTrigger}
                onPress={() => setIsColorModalOpen(true)}
                activeOpacity={0.7}
              >
                <Text style={styles.paintTriggerIcon}>🎨</Text>
                <Text style={styles.paintTriggerText}>Más colores</Text>
              </TouchableOpacity>

              {/* Swatches rápidos */}
              {QUICK_PALETTE.map((c) => {
                const isSelected = currentColor.toUpperCase() === c.toUpperCase();
                return (
                  <TouchableOpacity
                    key={c}
                    style={[
                      styles.colorSwatch,
                      { backgroundColor: c },
                      isSelected && styles.colorSwatchActive,
                    ]}
                    onPress={() => setCurrentColor(c)}
                    activeOpacity={0.7}
                  >
                    {isSelected && <View style={styles.swatchSelectedDot} />}
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        )}
      </View>

      {/* 5. Modales Interactivos */}
      <BrushSizeModal
        visible={isSizeModalOpen}
        currentSize={currentSize}
        onSizeChange={setCurrentSize}
        currentColor={currentColor}
        brushType={brushType}
        isEraser={isEraser}
        onClose={() => setIsSizeModalOpen(false)}
      />

      <PaintColorPickerModal
        visible={isColorModalOpen}
        currentColor={currentColor}
        onSelectColor={setCurrentColor}
        onClose={() => setIsColorModalOpen(false)}
      />

      <LayersModal
        visible={isLayersModalOpen}
        layers={layers}
        activeLayerId={activeLayerId}
        strokes={strokes}
        onSelectActiveLayer={setActiveLayerId}
        onAddLayer={handleAddLayer}
        onDeleteLayer={handleDeleteLayer}
        onToggleLayerVisibility={handleToggleLayerVisibility}
        onToggleLayerLock={handleToggleLayerLock}
        onMoveLayerUp={handleMoveLayerUp}
        onMoveLayerDown={handleMoveLayerDown}
        onChangeLayerOpacity={handleChangeLayerOpacity}
        onClearLayerStrokes={handleClearLayerStrokes}
        onClose={() => setIsLayersModalOpen(false)}
      />

      <PhotoImagePickerModal
        visible={isPhotoModalOpen}
        currentImage={backgroundImage}
        onSelectImage={setBackgroundImage}
        onChangeOpacity={(op) =>
          setBackgroundImage((prev) => (prev ? { ...prev, opacity: op } : null))
        }
        onRemoveImage={() => setBackgroundImage(null)}
        onClose={() => setIsPhotoModalOpen(false)}
      />
    </View>
  );
};

const getStyles = (colors: ThemeColors, isDark: boolean) =>
  StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  topBar: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    paddingHorizontal: 14,
    paddingBottom: 10,
    backgroundColor: colors.card,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  cancelBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: colors.surface,
  },
  cancelBtnText: {
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: '600' as const,
  },
  historyGroup: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 6,
  },
  actionBtn: {
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  actionBtnText: {
    color: colors.text,
    fontSize: 12,
    fontWeight: '600' as const,
  },
  sendBtn: {
    backgroundColor: colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 12,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.4,
    shadowRadius: 6,
    elevation: 4,
  },
  sendBtnText: {
    color: '#FFFFFF',
    fontWeight: '700' as const,
    fontSize: 13,
  },
  disabledBtn: {
    opacity: 0.35,
  },
  canvasFrame: {
    flex: 1,
    marginHorizontal: 12,
    marginTop: 8,
    marginBottom: 4,
    borderRadius: 20,
    overflow: 'hidden' as const,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    position: 'relative' as const,
    ...Platform.select({
      web: {
        cursor: 'crosshair',
        touchAction: 'none',
        userSelect: 'none',
      } as any,
      ios: {
        shadowColor: colors.shadow,
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: isDark ? 0.3 : 0.08,
        shadowRadius: 10,
      },
      android: {
        elevation: 6,
      },
    }),
  },
  photoBannerFloating: {
    position: 'absolute',
    top: 10,
    left: 10,
    zIndex: 10,
  },
  photoBannerPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: isDark ? 'rgba(30, 20, 35, 0.88)' : 'rgba(255, 255, 255, 0.92)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.primary,
    gap: 6,
  },
  photoBannerIcon: {
    fontSize: 13,
  },
  photoBannerText: {
    color: colors.text,
    fontSize: 11,
    fontWeight: '700',
  },
  photoBannerEdit: {
    color: colors.primary,
    fontSize: 11,
    fontWeight: '600',
  },
  bgPickerDrawer: {
    backgroundColor: colors.surface,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  bgPickerTitle: {
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: '600' as const,
    marginBottom: 8,
  },
  bgScroll: {
    flexDirection: 'row' as const,
  },
  bgCard: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    marginRight: 10,
    borderWidth: 1.5,
    minWidth: 72,
    alignItems: 'center' as const,
  },
  bgCardSelected: {
    borderColor: colors.primary,
    borderWidth: 2,
    transform: [{ scale: 1.05 }],
  },
  bgCardName: {
    fontSize: 11,
    fontWeight: '700' as const,
  },
  bottomMasterContainer: {
    backgroundColor: colors.card,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingTop: 8,
    gap: 4,
  },
  quickLayersBar: {
    paddingHorizontal: 10,
    paddingBottom: 2,
  },
  quickLayersScroll: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 6,
    paddingVertical: 2,
  },
  quickAddLayerBtn: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    backgroundColor: isDark ? '#2D1B36' : '#F3E8FF',
    borderWidth: 1.5,
    borderColor: isDark ? '#8B5CF6' : '#A855F7',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    gap: 4,
  },
  quickAddLayerIcon: {
    fontSize: 11,
  },
  quickAddLayerText: {
    color: isDark ? '#D8B4FE' : '#7C3AED',
    fontSize: 11,
    fontWeight: '700' as const,
  },
  layerChip: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 10,
    gap: 5,
  },
  layerChipActive: {
    backgroundColor: isDark ? '#281728' : '#FFE8EE',
    borderColor: colors.primary,
  },
  layerChipHidden: {
    opacity: 0.5,
  },
  layerChipDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.textMuted,
  },
  layerChipDotActive: {
    backgroundColor: colors.primary,
  },
  layerChipText: {
    color: colors.textSecondary,
    fontSize: 11,
    fontWeight: '600' as const,
  },
  layerChipTextActive: {
    color: colors.text,
    fontWeight: '700' as const,
  },
  layerChipCount: {
    color: colors.textMuted,
    fontSize: 10,
  },
  layerChipLock: {
    fontSize: 10,
  },
  manageLayersBtn: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 10,
  },
  manageLayersText: {
    color: colors.textSecondary,
    fontSize: 11,
    fontWeight: '600' as const,
  },
  bottomPaletteWrapper: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    paddingHorizontal: 12,
    paddingTop: 4,
  },
  paletteContainer: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 8,
    paddingVertical: 2,
  },
  paintPaletteTrigger: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    marginRight: 4,
  },
  paintTriggerIcon: {
    fontSize: 14,
  },
  paintTriggerText: {
    color: colors.text,
    fontSize: 11,
    fontWeight: '600' as const,
  },
  colorSwatch: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 2,
    borderColor: colors.borderSubtle,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  colorSwatchActive: {
    borderColor: colors.primary,
    transform: [{ scale: 1.15 }],
    shadowColor: colors.shadow,
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },
  swatchSelectedDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#FFFFFF',
  },
});
