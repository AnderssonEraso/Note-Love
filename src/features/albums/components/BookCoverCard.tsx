import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, Platform } from 'react-native';
import { Image } from 'expo-image';
import { Album } from '@/types/database';
import { useThemedStyles } from '@/hooks/use-theme';
import { BorderRadius, Shadows, ThemeColors } from '@/constants/theme';

interface BookCoverCardProps {
  album: Album;
  onPress: (album: Album) => void;
  onDelete?: (albumId: string) => void;
}

const CATEGORY_LABELS: Record<string, { label: string; icon: string }> = {
  trips: { label: 'Viajes', icon: '✈️' },
  dates: { label: 'Citas', icon: '🥂' },
  anniversary: { label: 'Aniversario', icon: '💍' },
  special: { label: 'Especiales', icon: '✨' },
  fun: { label: 'Divertidas', icon: '🤪' },
  custom: { label: 'Recuerdos', icon: '💖' },
};

export const BookCoverCard: React.FC<BookCoverCardProps> = ({ album, onPress, onDelete }) => {
  const styles = useThemedStyles(getStyles);
  const categoryMeta = CATEGORY_LABELS[album.category] || CATEGORY_LABELS.custom;

  const handleDelete = (e: any) => {
    e?.stopPropagation?.();
    const confirm = () => {
      if (onDelete) onDelete(album.id);
    };

    if (Platform.OS === 'web') {
      if (window.confirm(`¿Deseas eliminar el libro "${album.title}" y todas sus páginas?`)) {
        confirm();
      }
    } else {
      Alert.alert(
        'Eliminar Libro',
        `¿Estás seguro de que quieres eliminar el álbum "${album.title}"?`,
        [
          { text: 'Cancelar', style: 'cancel' },
          { text: 'Eliminar', style: 'destructive', onPress: confirm },
        ]
      );
    }
  };

  return (
    <TouchableOpacity
      style={styles.container}
      onPress={() => onPress(album)}
      activeOpacity={0.88}
    >
      {/* 3D Book Spine Shadow / Base */}
      <View style={[styles.bookCover, { backgroundColor: album.theme_color }]}>
        {/* Book Spine Texture Effect (Left Border) */}
        <View style={styles.spineBand} />
        <View style={styles.spineLine} />

        {/* Decorative Ribbon Bookmark */}
        <View style={styles.ribbonBookmark} />

        {/* Category Badge */}
        <View style={styles.categoryBadge}>
          <Text style={styles.categoryBadgeText}>
            {categoryMeta.icon} {categoryMeta.label}
          </Text>
        </View>

        {/* Delete option */}
        {onDelete && (
          <TouchableOpacity style={styles.deleteBtn} onPress={handleDelete}>
            <Text style={styles.deleteBtnText}>✕</Text>
          </TouchableOpacity>
        )}

        {/* Center Book Gold Frame / Content */}
        <View style={styles.goldFrame}>
          <Text style={styles.bookIcon}>{album.icon || '📖'}</Text>
          <Text style={styles.bookTitle} numberOfLines={2}>
            {album.title}
          </Text>
          {album.description && (
            <Text style={styles.bookDesc} numberOfLines={2}>
              {album.description}
            </Text>
          )}
        </View>

        {/* Bottom Page Count & Edge */}
        <View style={styles.footerRow}>
          <View style={styles.pageCountBadge}>
            <Text style={styles.pageCountText}>
              📸 {album.pages_count || 0} {album.pages_count === 1 ? 'foto' : 'fotos'}
            </Text>
          </View>
          <Text style={styles.openHint}>Abrir ➔</Text>
        </View>
      </View>
    </TouchableOpacity>
  );
};

const getStyles = (colors: ThemeColors, isDark: boolean) =>
  StyleSheet.create({
    container: {
      flex: 1,
      minWidth: 155,
      maxWidth: 185,
      margin: 8,
      ...Shadows.medium,
    },
    bookCover: {
      height: 235,
      borderRadius: 14,
      padding: 12,
      position: 'relative',
      justifyContent: 'space-between',
      overflow: 'hidden',
      borderWidth: 1.5,
      borderColor: 'rgba(255,255,255,0.25)',
      ...Platform.select({
        ios: {
          shadowColor: '#000',
          shadowOffset: { width: 3, height: 6 },
          shadowOpacity: 0.35,
          shadowRadius: 8,
        },
        android: {
          elevation: 6,
        },
      }),
    },
    spineBand: {
      position: 'absolute',
      left: 0,
      top: 0,
      bottom: 0,
      width: 14,
      backgroundColor: 'rgba(0,0,0,0.18)',
    },
    spineLine: {
      position: 'absolute',
      left: 14,
      top: 0,
      bottom: 0,
      width: 2,
      backgroundColor: 'rgba(255,255,255,0.2)',
    },
    ribbonBookmark: {
      position: 'absolute',
      top: 0,
      right: 24,
      width: 12,
      height: 32,
      backgroundColor: '#FFE500',
      borderBottomLeftRadius: 4,
      borderBottomRightRadius: 4,
      ...Shadows.subtle,
    },
    categoryBadge: {
      alignSelf: 'flex-start',
      marginLeft: 8,
      backgroundColor: 'rgba(0,0,0,0.3)',
      paddingHorizontal: 8,
      paddingVertical: 3,
      borderRadius: 10,
    },
    categoryBadgeText: {
      color: '#FFFFFF',
      fontSize: 10,
      fontWeight: '700',
    },
    deleteBtn: {
      position: 'absolute',
      top: 8,
      right: 8,
      width: 22,
      height: 22,
      borderRadius: 11,
      backgroundColor: 'rgba(0,0,0,0.35)',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 5,
    },
    deleteBtnText: {
      color: '#FFFFFF',
      fontSize: 10,
      fontWeight: '700',
    },
    goldFrame: {
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1.5,
      borderColor: 'rgba(255, 235, 170, 0.45)',
      borderRadius: 10,
      padding: 10,
      backgroundColor: 'rgba(0,0,0,0.12)',
      marginLeft: 8,
      marginRight: 2,
      gap: 4,
    },
    bookIcon: {
      fontSize: 26,
    },
    bookTitle: {
      color: '#FFFFFF',
      fontSize: 14,
      fontWeight: '800',
      textAlign: 'center',
      letterSpacing: 0.3,
    },
    bookDesc: {
      color: 'rgba(255,255,255,0.8)',
      fontSize: 10,
      textAlign: 'center',
      lineHeight: 13,
    },
    footerRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginLeft: 8,
    },
    pageCountBadge: {
      backgroundColor: 'rgba(0,0,0,0.3)',
      paddingHorizontal: 7,
      paddingVertical: 3,
      borderRadius: 8,
    },
    pageCountText: {
      color: '#FFFFFF',
      fontSize: 10,
      fontWeight: '700',
    },
    openHint: {
      color: 'rgba(255,255,255,0.85)',
      fontSize: 11,
      fontWeight: '700',
    },
  });
