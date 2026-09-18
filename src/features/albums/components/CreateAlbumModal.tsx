import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Platform,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { AlbumCategory } from '@/types/database';
import { useThemedStyles } from '@/hooks/use-theme';
import { BorderRadius, Shadows, ThemeColors } from '@/constants/theme';

interface CreateAlbumModalProps {
  visible: boolean;
  onClose: () => void;
  onCreate: (payload: {
    title: string;
    description: string;
    category: AlbumCategory;
    themeColor: string;
    icon: string;
  }) => Promise<void>;
}

const CATEGORIES: { id: AlbumCategory; label: string; icon: string }[] = [
  { id: 'trips', label: 'Viajes', icon: '✈️' },
  { id: 'dates', label: 'Citas', icon: '🥂' },
  { id: 'anniversary', label: 'Aniversario', icon: '💍' },
  { id: 'special', label: 'Especiales', icon: '✨' },
  { id: 'fun', label: 'Divertidas', icon: '🤪' },
  { id: 'custom', label: 'Recuerdos', icon: '💖' },
];

const THEME_COLORS = [
  { name: 'Rosa Amor', color: '#FF2E63' },
  { name: 'Púrpura Mágico', color: '#8B5CF6' },
  { name: 'Celeste Cielo', color: '#0EA5E9' },
  { name: 'Esmeralda', color: '#10B981' },
  { name: 'Ámbar Cálido', color: '#F59E0B' },
  { name: 'Fucsia Neón', color: '#EC4899' },
  { name: 'Cuero Noche', color: '#18181B' },
  { name: 'Vino Tinto', color: '#881337' },
];

const ICONS = ['📖', '✈️', '🏖️', '💍', '🥂', '📸', '💖', '🏰', '🎉', '🌟', '🛵', '☕'];

export const CreateAlbumModal: React.FC<CreateAlbumModalProps> = ({
  visible,
  onClose,
  onCreate,
}) => {
  const styles = useThemedStyles(getStyles);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<AlbumCategory>('special');
  const [themeColor, setThemeColor] = useState('#FF2E63');
  const [icon, setIcon] = useState('📖');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = async () => {
    setErrorMessage(null);
    if (!title.trim()) {
      const msg = 'Por favor escribe el título del libro o álbum.';
      setErrorMessage(msg);
      return;
    }

    setLoading(true);
    try {
      await onCreate({
        title: title.trim(),
        description: description.trim(),
        category,
        themeColor,
        icon,
      });
      setTitle('');
      setDescription('');
      setErrorMessage(null);
      onClose();
    } catch (e: any) {
      console.error('Error creating album:', e);
      const msg = e?.message || e?.details || (typeof e === 'string' ? e : JSON.stringify(e));
      setErrorMessage(msg);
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
        <View style={styles.card}>
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.titleGroup}>
              <Text style={styles.headerIcon}>📚</Text>
              <Text style={styles.headerTitle}>Crear Nuevo Libro de Fotos</Text>
            </View>
            <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
              <Text style={styles.closeBtnText}>✕</Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.body} showsVerticalScrollIndicator={false}>
            {/* Mensaje de Error si ocurre */}
            {errorMessage && (
              <View style={styles.errorBanner}>
                <Text style={styles.errorBannerTitle}>⚠️ Error al crear álbum:</Text>
                <Text style={styles.errorBannerText}>{errorMessage}</Text>
                {errorMessage.includes('relation') || errorMessage.includes('albums') ? (
                  <Text style={styles.errorBannerHelp}>
                    👉 Falta ejecutar la migración SQL en Supabase para crear la tabla "albums".
                  </Text>
                ) : null}
              </View>
            )}

            {/* Título */}
            <Text style={styles.label}>Título del Libro:</Text>
            <TextInput
              style={styles.textInput}
              placeholder="Ej. Nuestro Viaje a Cartagena, Citas 2026..."
              value={title}
              onChangeText={setTitle}
            />

            {/* Descripción */}
            <Text style={styles.label}>Dedicatoria / Descripción (Opcional):</Text>
            <TextInput
              style={[styles.textInput, styles.textArea]}
              placeholder="Ej. Recuerdos de nuestra escapada romántica..."
              multiline
              numberOfLines={2}
              value={description}
              onChangeText={setDescription}
            />

            {/* Categoría */}
            <Text style={styles.label}>Categoría:</Text>
            <View style={styles.categoriesGrid}>
              {CATEGORIES.map((c) => {
                const isSelected = category === c.id;
                return (
                  <TouchableOpacity
                    key={c.id}
                    style={[styles.categoryBtn, isSelected && styles.categoryBtnActive]}
                    onPress={() => setCategory(c.id)}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.categoryIcon}>{c.icon}</Text>
                    <Text
                      style={[styles.categoryLabel, isSelected && styles.categoryLabelActive]}
                    >
                      {c.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Color del Lomo / Portada */}
            <Text style={styles.label}>Color de la Portada:</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.colorsRow}>
              {THEME_COLORS.map((tc) => {
                const isSelected = themeColor === tc.color;
                return (
                  <TouchableOpacity
                    key={tc.color}
                    style={[
                      styles.colorCircle,
                      { backgroundColor: tc.color },
                      isSelected && styles.colorCircleActive,
                    ]}
                    onPress={() => setThemeColor(tc.color)}
                    activeOpacity={0.7}
                  >
                    {isSelected && <Text style={styles.checkIcon}>✓</Text>}
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            {/* Icono de Portada */}
            <Text style={styles.label}>Icono de Portada:</Text>
            <View style={styles.iconsRow}>
              {ICONS.map((ic) => {
                const isSelected = icon === ic;
                return (
                  <TouchableOpacity
                    key={ic}
                    style={[styles.iconBtn, isSelected && styles.iconBtnActive]}
                    onPress={() => setIcon(ic)}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.iconText}>{ic}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </ScrollView>

          {/* Footer */}
          <View style={styles.footer}>
            <TouchableOpacity style={styles.cancelBtn} onPress={onClose} disabled={loading}>
              <Text style={styles.cancelBtnText}>Cancelar</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.createBtn, { backgroundColor: themeColor }, loading && { opacity: 0.6 }]}
              onPress={handleSubmit}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="#fff" size="small" />
              ) : (
                <Text style={styles.createBtnText}>📖 Crear Libro</Text>
              )}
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
      backgroundColor: 'rgba(0,0,0,0.65)',
      justifyContent: 'center',
      alignItems: 'center',
      padding: 16,
    },
    card: {
      width: '100%',
      maxWidth: 420,
      maxHeight: '85%',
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
      paddingHorizontal: 18,
      paddingVertical: 14,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
      backgroundColor: colors.surface,
    },
    titleGroup: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    headerIcon: {
      fontSize: 18,
    },
    headerTitle: {
      fontSize: 15,
      fontWeight: '800',
      color: colors.text,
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
    },
    label: {
      fontSize: 12,
      fontWeight: '700',
      color: colors.textSecondary,
      marginTop: 10,
      marginBottom: 6,
    },
    textInput: {
      backgroundColor: colors.inputBackground,
      borderWidth: 1,
      borderColor: colors.inputBorder,
      borderRadius: BorderRadius.md,
      paddingHorizontal: 14,
      paddingVertical: 10,
      color: colors.text,
      fontSize: 14,
    },
    textArea: {
      minHeight: 54,
      textAlignVertical: 'top',
    },
    categoriesGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 8,
    },
    categoryBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderRadius: BorderRadius.md,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
    },
    categoryBtnActive: {
      backgroundColor: isDark ? '#381628' : '#FFE8F0',
      borderColor: colors.primary,
    },
    categoryIcon: {
      fontSize: 14,
    },
    categoryLabel: {
      fontSize: 12,
      fontWeight: '600',
      color: colors.text,
    },
    categoryLabelActive: {
      color: colors.primary,
      fontWeight: '700',
    },
    colorsRow: {
      flexDirection: 'row',
      paddingVertical: 4,
    },
    colorCircle: {
      width: 38,
      height: 38,
      borderRadius: 19,
      marginRight: 10,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 2,
      borderColor: 'rgba(255,255,255,0.3)',
    },
    colorCircleActive: {
      borderColor: '#FFFFFF',
      transform: [{ scale: 1.15 }],
      ...Shadows.medium,
    },
    checkIcon: {
      color: '#FFFFFF',
      fontWeight: '900',
      fontSize: 16,
    },
    iconsRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 8,
      marginBottom: 10,
    },
    iconBtn: {
      width: 38,
      height: 38,
      borderRadius: 10,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
    iconBtnActive: {
      borderColor: colors.primary,
      backgroundColor: isDark ? '#381628' : '#FFE8F0',
      transform: [{ scale: 1.12 }],
    },
    iconText: {
      fontSize: 18,
    },
    footer: {
      flexDirection: 'row',
      justifyContent: 'flex-end',
      gap: 10,
      paddingHorizontal: 16,
      paddingVertical: 12,
      borderTopWidth: 1,
      borderTopColor: colors.border,
      backgroundColor: colors.surface,
    },
    cancelBtn: {
      paddingHorizontal: 16,
      paddingVertical: 10,
      borderRadius: BorderRadius.md,
      backgroundColor: colors.backgroundElement,
    },
    cancelBtnText: {
      color: colors.text,
      fontSize: 13,
      fontWeight: '600',
    },
    createBtn: {
      paddingHorizontal: 20,
      paddingVertical: 10,
      borderRadius: BorderRadius.md,
      ...Shadows.glow('#FF2E63'),
    },
    createBtnText: {
      color: '#FFFFFF',
      fontSize: 13,
      fontWeight: '700',
    },
    errorBanner: {
      backgroundColor: isDark ? 'rgba(239, 68, 68, 0.15)' : '#FEF2F2',
      borderWidth: 1,
      borderColor: '#EF4444',
      borderRadius: BorderRadius.md,
      padding: 12,
      marginBottom: 14,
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
    errorBannerHelp: {
      color: '#EF4444',
      fontSize: 11,
      fontWeight: '600',
      marginTop: 4,
    },
  });
