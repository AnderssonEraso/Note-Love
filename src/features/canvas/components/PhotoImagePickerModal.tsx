import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  Platform,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useThemedStyles } from '@/hooks/use-theme';
import { BorderRadius, Shadows, ThemeColors } from '@/constants/theme';
import * as ImagePicker from 'expo-image-picker';

export interface CanvasBackgroundImage {
  uri: string;
  base64?: string;
  opacity: number;
}

interface PhotoImagePickerModalProps {
  visible: boolean;
  currentImage: CanvasBackgroundImage | null;
  onSelectImage: (image: CanvasBackgroundImage) => void;
  onChangeOpacity: (opacity: number) => void;
  onRemoveImage: () => void;
  onClose: () => void;
}

const OPACITY_PRESETS = [
  { label: '100%', value: 1.0, desc: 'Original' },
  { label: '75%', value: 0.75, desc: 'Suave' },
  { label: '50%', value: 0.5, desc: 'Calcar' },
  { label: '30%', value: 0.3, desc: 'Tenue' },
];

export const PhotoImagePickerModal: React.FC<PhotoImagePickerModalProps> = ({
  visible,
  currentImage,
  onSelectImage,
  onChangeOpacity,
  onRemoveImage,
  onClose,
}) => {
  const styles = useThemedStyles(getStyles);
  const [loading, setLoading] = useState<boolean>(false);

  // Selector Web de archivo nativo (fallback ultra-compatible)
  const handlePickWebFile = (isCamera = false) => {
    if (typeof document === 'undefined') return;
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    if (isCamera) {
      input.capture = 'environment';
    }
    input.onchange = (e: any) => {
      const file = e.target?.files?.[0];
      if (file) {
        setLoading(true);
        const reader = new FileReader();
        reader.onload = (event) => {
          const result = event.target?.result as string;
          if (result) {
            onSelectImage({
              uri: result,
              base64: result,
              opacity: currentImage?.opacity ?? 1.0,
            });
            onClose();
          }
          setLoading(false);
        };
        reader.onerror = () => {
          setLoading(false);
          window.alert('Error al leer la imagen seleccionada');
        };
        reader.readAsDataURL(file);
      }
    };
    input.click();
  };

  const handlePickGallery = async () => {
    if (Platform.OS === 'web') {
      handlePickWebFile(false);
      return;
    }

    try {
      setLoading(true);
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(
          'Permiso denegado',
          'Necesitamos permiso para acceder a tu galería de fotos.'
        );
        setLoading(false);
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [4, 5],
        quality: 0.85,
        base64: true,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const asset = result.assets[0];
        const base64Uri = asset.base64
          ? `data:image/jpeg;base64,${asset.base64}`
          : asset.uri;

        onSelectImage({
          uri: asset.uri,
          base64: base64Uri,
          opacity: currentImage?.opacity ?? 1.0,
        });
        onClose();
      }
    } catch (err) {
      console.error('Error selecting from gallery:', err);
      Alert.alert('Error', 'No se pudo cargar la imagen desde la galería.');
    } finally {
      setLoading(false);
    }
  };

  const handleTakePhoto = async () => {
    if (Platform.OS === 'web') {
      handlePickWebFile(true);
      return;
    }

    try {
      setLoading(true);
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(
          'Permiso de Cámara Requerido',
          'Necesitamos permiso para usar la cámara y tomar una foto.'
        );
        setLoading(false);
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        allowsEditing: true,
        aspect: [4, 5],
        quality: 0.85,
        base64: true,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const asset = result.assets[0];
        const base64Uri = asset.base64
          ? `data:image/jpeg;base64,${asset.base64}`
          : asset.uri;

        onSelectImage({
          uri: asset.uri,
          base64: base64Uri,
          opacity: currentImage?.opacity ?? 1.0,
        });
        onClose();
      }
    } catch (err) {
      console.error('Error taking photo:', err);
      Alert.alert('Error', 'No se pudo tomar la foto con la cámara.');
    } finally {
      setLoading(false);
    }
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
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.titleGroup}>
              <Text style={styles.headerIcon}>📷</Text>
              <Text style={styles.title}>Foto de Fondo para Dibujar</Text>
            </View>
            <TouchableOpacity style={styles.closeBtn} onPress={onClose} activeOpacity={0.7}>
              <Text style={styles.closeBtnText}>✕</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.body}>
            <Text style={styles.subtitle}>
              Toma una foto o sube una imagen para dibujar encima, calcar o dedicar notas de amor personalizadas.
            </Text>

            {loading ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#FF2E63" />
                <Text style={styles.loadingText}>Procesando imagen...</Text>
              </View>
            ) : (
              <>
                {/* Botones de Acción Principales */}
                <View style={styles.actionButtonsRow}>
                  <TouchableOpacity
                    style={[styles.primaryActionBtn, styles.cameraBtn]}
                    onPress={handleTakePhoto}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.actionBtnEmoji}>📸</Text>
                    <Text style={styles.actionBtnTitle}>Tomar Foto</Text>
                    <Text style={styles.actionBtnSubtitle}>Usar la cámara</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.primaryActionBtn, styles.galleryBtn]}
                    onPress={handlePickGallery}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.actionBtnEmoji}>🖼️</Text>
                    <Text style={styles.actionBtnTitle}>Galería</Text>
                    <Text style={styles.actionBtnSubtitle}>Elegir del álbum</Text>
                  </TouchableOpacity>
                </View>

                {/* Si ya hay imagen activa, mostrar controles de opacidad y eliminar */}
                {currentImage && (
                  <View style={styles.activePhotoSection}>
                    <View style={styles.activePhotoHeader}>
                      <Text style={styles.sectionLabel}>Atenuar foto para dibujar encima:</Text>
                    </View>

                    <View style={styles.opacityRow}>
                      {OPACITY_PRESETS.map((preset) => {
                        const isSelected =
                          Math.abs((currentImage.opacity ?? 1.0) - preset.value) < 0.05;
                        return (
                          <TouchableOpacity
                            key={preset.label}
                            style={[
                              styles.opacityBtn,
                              isSelected && styles.opacityBtnActive,
                            ]}
                            onPress={() => onChangeOpacity(preset.value)}
                            activeOpacity={0.7}
                          >
                            <Text
                              style={[
                                styles.opacityValueText,
                                isSelected && styles.opacityValueTextActive,
                              ]}
                            >
                              {preset.label}
                            </Text>
                            <Text
                              style={[
                                styles.opacityDescText,
                                isSelected && styles.opacityDescTextActive,
                              ]}
                            >
                              {preset.desc}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>

                    <TouchableOpacity
                      style={styles.removePhotoBtn}
                      onPress={() => {
                        onRemoveImage();
                        onClose();
                      }}
                      activeOpacity={0.7}
                    >
                      <Text style={styles.removePhotoIcon}>🗑️</Text>
                      <Text style={styles.removePhotoText}>Quitar foto del lienzo</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </>
            )}
          </View>

          {/* Footer */}
          <View style={styles.footer}>
            <TouchableOpacity style={styles.doneBtn} onPress={onClose} activeOpacity={0.7}>
              <Text style={styles.doneBtnText}>Cerrar</Text>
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
      ...Shadows.medium,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      backgroundColor: colors.surface,
      paddingHorizontal: 16,
      paddingVertical: 14,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    titleGroup: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    headerIcon: {
      fontSize: 18,
    },
    title: {
      color: colors.text,
      fontSize: 15,
      fontWeight: '700',
    },
    closeBtn: {
      width: 26,
      height: 26,
      borderRadius: 6,
      backgroundColor: colors.backgroundElement,
      alignItems: 'center',
      justifyContent: 'center',
    },
    closeBtnText: {
      color: colors.textSecondary,
      fontSize: 12,
      fontWeight: '700',
    },
    body: {
      padding: 16,
      gap: 16,
    },
    subtitle: {
      color: colors.textSecondary,
      fontSize: 13,
      lineHeight: 18,
    },
    loadingContainer: {
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: 32,
      gap: 12,
    },
    loadingText: {
      color: colors.textSecondary,
      fontSize: 13,
      fontWeight: '600',
    },
    actionButtonsRow: {
      flexDirection: 'row',
      gap: 12,
    },
    primaryActionBtn: {
      flex: 1,
      paddingVertical: 18,
      paddingHorizontal: 12,
      borderRadius: BorderRadius.lg,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1.5,
      gap: 4,
    },
    cameraBtn: {
      backgroundColor: isDark ? '#2B1522' : '#FFF0F5',
      borderColor: colors.primary,
      ...Shadows.glow(colors.primary),
    },
    galleryBtn: {
      backgroundColor: isDark ? '#192036' : '#EFF6FF',
      borderColor: '#38BDF8',
    },
    actionBtnEmoji: {
      fontSize: 28,
      marginBottom: 2,
    },
    actionBtnTitle: {
      color: colors.text,
      fontSize: 14,
      fontWeight: '700',
    },
    actionBtnSubtitle: {
      color: colors.textSecondary,
      fontSize: 11,
    },
    activePhotoSection: {
      backgroundColor: colors.surfaceSubtle,
      borderRadius: BorderRadius.md,
      padding: 12,
      borderWidth: 1,
      borderColor: colors.border,
      gap: 10,
    },
    activePhotoHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    sectionLabel: {
      color: colors.text,
      fontSize: 12,
      fontWeight: '700',
    },
    opacityRow: {
      flexDirection: 'row',
      gap: 8,
    },
    opacityBtn: {
      flex: 1,
      paddingVertical: 8,
      borderRadius: 8,
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
    opacityBtnActive: {
      borderColor: colors.primary,
      backgroundColor: isDark ? '#381628' : '#FFE8F0',
    },
    opacityValueText: {
      fontSize: 12,
      fontWeight: '700',
      color: colors.text,
    },
    opacityValueTextActive: {
      color: colors.primary,
    },
    opacityDescText: {
      fontSize: 9,
      color: colors.textSecondary,
      marginTop: 1,
    },
    opacityDescTextActive: {
      color: colors.primary,
      fontWeight: '600',
    },
    removePhotoBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: 8,
      borderRadius: 8,
      backgroundColor: isDark ? '#2D1418' : '#FEE2E2',
      gap: 6,
      marginTop: 2,
    },
    removePhotoIcon: {
      fontSize: 12,
    },
    removePhotoText: {
      color: '#EF4444',
      fontSize: 12,
      fontWeight: '700',
    },
    footer: {
      flexDirection: 'row',
      justifyContent: 'flex-end',
      paddingHorizontal: 16,
      paddingVertical: 12,
      backgroundColor: colors.surface,
      borderTopWidth: 1,
      borderTopColor: colors.border,
    },
    doneBtn: {
      paddingHorizontal: 18,
      paddingVertical: 8,
      borderRadius: 10,
      backgroundColor: colors.backgroundElement,
    },
    doneBtnText: {
      color: colors.text,
      fontSize: 13,
      fontWeight: '600',
    },
  });
