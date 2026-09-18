import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Platform,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { useThemedStyles } from '@/hooks/use-theme';
import { BorderRadius, Shadows, ThemeColors } from '@/constants/theme';
import { albumsService } from '@/service/albumsService';
import { useAuth } from '@/context/AuthContext';
import { Album } from '@/types/database';

interface AddPageModalProps {
  visible: boolean;
  album: Album | null;
  pageNumber: number;
  onClose: () => void;
  onPageAdded: () => void;
}

const DOODLE_PRESETS = [
  '❤️', '✨', '💍', '✈️', '🥂', '🌸', '🧸', '💋', '💌', '🧁', '🏖️', '☕'
];

export const AddPageModal: React.FC<AddPageModalProps> = ({
  visible,
  album,
  pageNumber,
  onClose,
  onPageAdded,
}) => {
  const styles = useThemedStyles(getStyles);
  const { user } = useAuth();

  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [photoBase64, setPhotoBase64] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [caption, setCaption] = useState('');
  const [locationName, setLocationName] = useState('');
  const [dateTaken, setDateTaken] = useState(new Date().toISOString().split('T')[0]);
  const [selectedDoodle, setSelectedDoodle] = useState<string>('❤️');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const resetForm = () => {
    setPhotoUri(null);
    setPhotoBase64(null);
    setTitle('');
    setCaption('');
    setLocationName('');
    setDateTaken(new Date().toISOString().split('T')[0]);
    setSelectedDoodle('❤️');
    setErrorMessage(null);
  };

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
            setPhotoUri(result);
            setPhotoBase64(result);
          }
          setLoading(false);
        };
        reader.onerror = () => {
          setLoading(false);
          if (Platform.OS === 'web') window.alert('Error al leer la imagen seleccionada');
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

        setPhotoUri(asset.uri);
        setPhotoBase64(base64Uri);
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

        setPhotoUri(asset.uri);
        setPhotoBase64(base64Uri);
      }
    } catch (err) {
      console.error('Error taking photo:', err);
      Alert.alert('Error', 'No se pudo tomar la foto con la cámara.');
    } finally {
      setLoading(false);
    }
  };

  const handleSavePage = async () => {
    if (!album || !user) return;
    if (!photoUri) {
      const msg = 'Por favor selecciona o toma una foto para este recuerdo.';
      if (Platform.OS === 'web') window.alert(msg);
      else Alert.alert('Foto requerida', msg);
      return;
    }

    try {
      setLoading(true);
      setErrorMessage(null);
      let finalPhotoUrl = photoUri;

      // Subir foto al almacenamiento
      const uploadedUrl = await albumsService.uploadAlbumPhoto(
        album.couple_id,
        photoBase64 || photoUri
      );

      if (uploadedUrl) {
        finalPhotoUrl = uploadedUrl;
      }

      const { data, error } = await albumsService.addAlbumPage({
        albumId: album.id,
        pageNumber: pageNumber,
        imageUrl: finalPhotoUrl,
        title: title.trim() || undefined,
        caption: caption.trim() || undefined,
        location: locationName.trim() || undefined,
        dateTaken: dateTaken || undefined,
        miniDrawingSvg: selectedDoodle || undefined,
        createdBy: user.id,
      });

      if (error) {
        console.error('Error adding album page in Supabase:', error);
        const errMsg = error.message || error.details || (typeof error === 'string' ? error : JSON.stringify(error));
        setErrorMessage(errMsg);
        return;
      }

      resetForm();
      onPageAdded();
      onClose();
    } catch (err: any) {
      console.error('Error saving album page:', err);
      const errMsg = err?.message || (typeof err === 'string' ? err : JSON.stringify(err));
      setErrorMessage(errMsg);
    } finally {
      setLoading(false);
    }
  };

  if (!visible) return null;

  return (
    <View style={styles.overlay}>
      <View style={styles.dialogCard}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.titleGroup}>
            <Text style={styles.headerIcon}>📷</Text>
            <View>
              <Text style={styles.title}>Agregar Foto al Álbum</Text>
              <Text style={styles.subtitleHeader}>Página {pageNumber} de "{album?.title}"</Text>
            </View>
          </View>
          <TouchableOpacity style={styles.closeBtn} onPress={onClose} activeOpacity={0.7}>
            <Text style={styles.closeBtnText}>✕</Text>
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.body} contentContainerStyle={styles.bodyContent} showsVerticalScrollIndicator={false}>
          {/* Error Banner si ocurre */}
          {errorMessage && (
            <View style={styles.errorBanner}>
              <Text style={styles.errorBannerTitle}>⚠️ Error al guardar página:</Text>
              <Text style={styles.errorBannerText}>{errorMessage}</Text>
            </View>
          )}

          {loading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color="#FF2E63" />
              <Text style={styles.loadingText}>Procesando imagen y recuerdo...</Text>
            </View>
          ) : (
            <>
              {/* Botones de Selección Idénticos a Notas */}
              {!photoUri ? (
                <View style={styles.sectionContainer}>
                  <Text style={styles.sectionSubtitle}>
                    Toma una foto con la cámara o elige una imagen de tu galería para agregar este recuerdo a tu libro.
                  </Text>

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
                </View>
              ) : (
                /* Vista Previa de la Foto y Datos del Recuerdo */
                <View style={styles.photoFormContainer}>
                  <View style={styles.previewBox}>
                    <Image
                      source={{ uri: photoUri }}
                      style={styles.previewImage}
                      contentFit="cover"
                      transition={200}
                    />
                    <View style={styles.previewDoodleBadge}>
                      <Text style={styles.previewDoodleEmoji}>{selectedDoodle}</Text>
                    </View>
                    <TouchableOpacity
                      style={styles.changePhotoBtn}
                      onPress={() => setPhotoUri(null)}
                      activeOpacity={0.8}
                    >
                      <Text style={styles.changePhotoText}>🔄 Cambiar Foto</Text>
                    </TouchableOpacity>
                  </View>

                  {/* Selector de Sticker / Detalle */}
                  <View style={styles.fieldGroup}>
                    <Text style={styles.fieldLabel}>Sticker o Detalle Decorativo 💕</Text>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.doodleScroll}>
                      {DOODLE_PRESETS.map((doodle) => {
                        const isSelected = selectedDoodle === doodle;
                        return (
                          <TouchableOpacity
                            key={doodle}
                            style={[styles.doodleBtn, isSelected && styles.doodleBtnSelected]}
                            onPress={() => setSelectedDoodle(doodle)}
                            activeOpacity={0.7}
                          >
                            <Text style={styles.doodleBtnText}>{doodle}</Text>
                          </TouchableOpacity>
                        );
                      })}
                    </ScrollView>
                  </View>

                  {/* Título */}
                  <View style={styles.fieldGroup}>
                    <Text style={styles.fieldLabel}>Título del Recuerdo (Opcional)</Text>
                    <TextInput
                      style={styles.input}
                      value={title}
                      onChangeText={setTitle}
                      placeholder="Ej: Nuestra primera cena juntos..."
                      placeholderTextColor={styles.placeholder.color}
                      maxLength={60}
                    />
                  </View>

                  {/* Dedicatoria */}
                  <View style={styles.fieldGroup}>
                    <Text style={styles.fieldLabel}>Nota o Dedicatoria de Amor 💌</Text>
                    <TextInput
                      style={[styles.input, styles.textArea]}
                      value={caption}
                      onChangeText={setCaption}
                      placeholder="Escribe lo que significó este momento para ustedes..."
                      placeholderTextColor={styles.placeholder.color}
                      multiline
                      numberOfLines={3}
                      maxLength={250}
                    />
                  </View>

                  {/* Lugar y Fecha */}
                  <View style={styles.rowInputs}>
                    <View style={[styles.fieldGroup, { flex: 1 }]}>
                      <Text style={styles.fieldLabel}>Lugar 📍</Text>
                      <TextInput
                        style={styles.input}
                        value={locationName}
                        onChangeText={setLocationName}
                        placeholder="Ej: Cartagena"
                        placeholderTextColor={styles.placeholder.color}
                      />
                    </View>
                    <View style={[styles.fieldGroup, { flex: 1 }]}>
                      <Text style={styles.fieldLabel}>Fecha 📅</Text>
                      <TextInput
                        style={styles.input}
                        value={dateTaken}
                        onChangeText={setDateTaken}
                        placeholder="AAAA-MM-DD"
                        placeholderTextColor={styles.placeholder.color}
                      />
                    </View>
                  </View>
                </View>
              )}
            </>
          )}
        </ScrollView>

        {/* Footer */}
        <View style={styles.footer}>
          <TouchableOpacity style={styles.cancelBtn} onPress={onClose} activeOpacity={0.7}>
            <Text style={styles.cancelBtnText}>Cerrar</Text>
          </TouchableOpacity>

          {photoUri && (
            <TouchableOpacity
              style={[styles.saveBtn, loading && styles.saveBtnDisabled]}
              onPress={handleSavePage}
              disabled={loading}
              activeOpacity={0.8}
            >
              <Text style={styles.saveBtnText}>Pegar en el Libro 📖✨</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </View>
  );
};

const getStyles = (colors: ThemeColors, isDark: boolean) =>
  StyleSheet.create({
    overlay: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      width: '100%',
      height: '100%',
      backgroundColor: colors.backdrop,
      justifyContent: 'center',
      alignItems: 'center',
      paddingHorizontal: 16,
      paddingVertical: 24,
      zIndex: 99999,
      elevation: 99999,
    },
    dialogCard: {
      width: '100%',
      maxWidth: 380,
      maxHeight: '88%',
      backgroundColor: colors.card,
      borderRadius: BorderRadius.xxl,
      borderWidth: 1.5,
      borderColor: colors.cardBorder,
      overflow: 'hidden',
      alignSelf: 'center',
      ...Shadows.large,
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
      gap: 10,
    },
    headerIcon: {
      fontSize: 20,
    },
    title: {
      color: colors.text,
      fontSize: 15,
      fontWeight: '700',
    },
    subtitleHeader: {
      color: colors.textSecondary,
      fontSize: 11,
      marginTop: 1,
    },
    closeBtn: {
      width: 28,
      height: 28,
      borderRadius: 8,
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
      flexGrow: 0,
      flexShrink: 1,
    },
    bodyContent: {
      padding: 16,
      gap: 14,
    },
    sectionContainer: {
      gap: 14,
      paddingVertical: 8,
    },
    sectionSubtitle: {
      color: colors.textSecondary,
      fontSize: 13,
      lineHeight: 18,
      textAlign: 'center',
    },
    loadingContainer: {
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: 36,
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
      paddingVertical: 20,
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
      fontSize: 30,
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
    photoFormContainer: {
      gap: 12,
    },
    previewBox: {
      position: 'relative',
      borderRadius: BorderRadius.lg,
      overflow: 'hidden',
      borderWidth: 2,
      borderColor: colors.border,
      aspectRatio: 4 / 3,
      backgroundColor: '#000',
    },
    previewImage: {
      width: '100%',
      height: '100%',
    },
    previewDoodleBadge: {
      position: 'absolute',
      top: 10,
      right: 10,
      backgroundColor: 'rgba(0,0,0,0.65)',
      paddingHorizontal: 8,
      paddingVertical: 4,
      borderRadius: 12,
    },
    previewDoodleEmoji: {
      fontSize: 18,
    },
    changePhotoBtn: {
      position: 'absolute',
      bottom: 10,
      alignSelf: 'center',
      backgroundColor: 'rgba(0,0,0,0.75)',
      paddingHorizontal: 14,
      paddingVertical: 6,
      borderRadius: 20,
    },
    changePhotoText: {
      color: '#FFFFFF',
      fontSize: 12,
      fontWeight: '700',
    },
    fieldGroup: {
      gap: 6,
    },
    fieldLabel: {
      color: colors.text,
      fontSize: 12,
      fontWeight: '600',
    },
    doodleScroll: {
      gap: 8,
      paddingVertical: 2,
    },
    doodleBtn: {
      width: 40,
      height: 40,
      borderRadius: 12,
      backgroundColor: colors.surface,
      borderWidth: 1.5,
      borderColor: colors.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
    doodleBtnSelected: {
      borderColor: colors.primary,
      backgroundColor: isDark ? '#381628' : '#FFE8F0',
      transform: [{ scale: 1.1 }],
    },
    doodleBtnText: {
      fontSize: 18,
    },
    input: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: BorderRadius.md,
      paddingHorizontal: 12,
      paddingVertical: 10,
      color: colors.text,
      fontSize: 14,
    },
    textArea: {
      height: 65,
      textAlignVertical: 'top',
    },
    placeholder: {
      color: colors.textSecondary,
    },
    rowInputs: {
      flexDirection: 'row',
      gap: 12,
    },
    errorBanner: {
      backgroundColor: isDark ? 'rgba(239, 68, 68, 0.15)' : '#FEF2F2',
      borderWidth: 1,
      borderColor: '#EF4444',
      borderRadius: BorderRadius.md,
      padding: 12,
      marginBottom: 6,
      gap: 4,
    },
    errorBannerTitle: {
      color: '#EF4444',
      fontSize: 13,
      fontWeight: '700',
    },
    errorBannerText: {
      color: colors.text,
      fontSize: 12,
      lineHeight: 16,
    },
    footer: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingHorizontal: 16,
      paddingVertical: 12,
      backgroundColor: colors.surface,
      borderTopWidth: 1,
      borderTopColor: colors.border,
    },
    cancelBtn: {
      paddingHorizontal: 16,
      paddingVertical: 10,
      borderRadius: 10,
      backgroundColor: colors.backgroundElement,
    },
    cancelBtnText: {
      color: colors.textSecondary,
      fontSize: 13,
      fontWeight: '600',
    },
    saveBtn: {
      paddingHorizontal: 18,
      paddingVertical: 10,
      borderRadius: 10,
      backgroundColor: colors.primary,
      ...Shadows.small,
    },
    saveBtnDisabled: {
      opacity: 0.6,
    },
    saveBtnText: {
      color: '#FFFFFF',
      fontSize: 13,
      fontWeight: '700',
    },
  });
