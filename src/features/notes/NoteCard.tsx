import React, { useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, Platform } from 'react-native';
import { Image } from 'expo-image';
import { Note } from '@/types/database';
import { useThemedStyles } from '@/hooks/use-theme';
import { BorderRadius, Shadows, ThemeColors } from '@/constants/theme';
import { notesService } from '@/service/notesService';

interface NoteCardProps {
  note: Note;
  currentUserId: string;
  onOpenComments: (note: Note) => void;
  onDelete?: (noteId: string) => void;
  onTogglePin?: (noteId: string, isPinned: boolean) => void;
  onToggleFavorite?: (noteId: string, isFavorite: boolean) => void;
  onReact?: (noteId: string, emoji: string) => void;
}

const QUICK_REACTION_EMOJIS = ['❤️', '🔥', '🥰', '🥺', '✨', '💋'];

export const NoteCard: React.FC<NoteCardProps> = ({
  note,
  currentUserId,
  onOpenComments,
  onDelete,
  onTogglePin,
  onToggleFavorite,
  onReact,
}) => {
  const styles = useThemedStyles(getStyles);
  const isMe = note.sender_id === currentUserId;
  const senderName = isMe ? 'Tú' : note.sender_profile?.display_name || 'Tu pareja';

  // Si soy el receptor y la nota no ha sido vista, marcar como vista automáticamente
  useEffect(() => {
    if (!isMe && note.status !== 'seen') {
      notesService.markNoteAsSeen(note.id);
    }
  }, [note.id, isMe, note.status]);

  const handleDelete = () => {
    const confirmDelete = () => {
      if (onDelete) onDelete(note.id);
    };

    if (Platform.OS === 'web') {
      if (window.confirm('¿Deseas eliminar esta nota?')) confirmDelete();
    } else {
      Alert.alert('Eliminar Nota', '¿Estás seguro de que quieres eliminar esta nota?', [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Eliminar', style: 'destructive', onPress: confirmDelete },
      ]);
    }
  };

  const formattedDate = new Date(note.created_at).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  // Agrupar reacciones por tipo de emoji
  const reactionsMap: Record<string, { count: number; reactedByMe: boolean }> = {};
  if (note.reactions && Array.isArray(note.reactions)) {
    note.reactions.forEach((r) => {
      if (!reactionsMap[r.reaction_type]) {
        reactionsMap[r.reaction_type] = { count: 0, reactedByMe: false };
      }
      reactionsMap[r.reaction_type].count += 1;
      if (r.user_id === currentUserId) {
        reactionsMap[r.reaction_type].reactedByMe = true;
      }
    });
  }

  return (
    <View style={[styles.card, note.is_pinned && styles.cardPinned]}>
      {/* Pinned Badge si está fijada */}
      {note.is_pinned && (
        <View style={styles.pinnedBanner}>
          <Text style={styles.pinnedBannerIcon}>📌</Text>
          <Text style={styles.pinnedBannerText}>Nota Fijada en el Espacio</Text>
        </View>
      )}

      {/* Top Header */}
      <View style={styles.header}>
        <View style={styles.senderInfo}>
          <View style={[styles.avatar, isMe ? styles.myAvatar : styles.partnerAvatar]}>
            <Text style={styles.avatarText}>{isMe ? '💌' : '💖'}</Text>
          </View>
          <View>
            <View style={styles.nameStatusRow}>
              <Text style={styles.senderName}>{senderName}</Text>
              {/* Estado de Lectura */}
              {isMe && (
                <View style={[styles.statusBadge, note.status === 'seen' && styles.statusBadgeSeen]}>
                  <Text style={styles.statusBadgeText}>
                    {note.status === 'seen' ? '👀 Visto' : '✓ Enviado'}
                  </Text>
                </View>
              )}
            </View>
            <Text style={styles.dateText}>{formattedDate}</Text>
          </View>
        </View>

        {/* Acciones de la Tarjeta (Pin, Favorito, Eliminar) */}
        <View style={styles.topActions}>
          {onToggleFavorite && (
            <TouchableOpacity
              style={[styles.actionIconBtn, note.is_favorite && styles.actionIconBtnActive]}
              onPress={() => onToggleFavorite(note.id, !note.is_favorite)}
              activeOpacity={0.7}
            >
              <Text style={styles.actionIconText}>{note.is_favorite ? '⭐' : '☆'}</Text>
            </TouchableOpacity>
          )}

          {onTogglePin && (
            <TouchableOpacity
              style={[styles.actionIconBtn, note.is_pinned && styles.actionIconBtnActive]}
              onPress={() => onTogglePin(note.id, !note.is_pinned)}
              activeOpacity={0.7}
            >
              <Text style={styles.actionIconText}>📌</Text>
            </TouchableOpacity>
          )}

          {isMe && onDelete && (
            <TouchableOpacity style={styles.deleteBtn} onPress={handleDelete} activeOpacity={0.7}>
              <Text style={styles.deleteText}>✕</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Título opcional de la nota */}
      {note.title && (
        <View style={styles.titleContainer}>
          <Text style={styles.noteTitle}>{note.title}</Text>
        </View>
      )}

      {/* Imagen / Lienzo del Dibujo */}
      <View style={styles.imageContainer}>
        <Image
          source={{ uri: note.image_url }}
          style={styles.image}
          contentFit="contain"
        />
      </View>

      {/* Reacciones Activas Agrupadas */}
      {Object.keys(reactionsMap).length > 0 && (
        <View style={styles.activeReactionsRow}>
          {Object.entries(reactionsMap).map(([emoji, meta]) => (
            <TouchableOpacity
              key={emoji}
              style={[styles.reactionPill, meta.reactedByMe && styles.reactionPillActive]}
              onPress={() => onReact && onReact(note.id, emoji)}
              activeOpacity={0.7}
            >
              <Text style={styles.reactionPillEmoji}>{emoji}</Text>
              <Text style={[styles.reactionPillCount, meta.reactedByMe && styles.reactionPillCountActive]}>
                {meta.count}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      )}

      {/* Footer / Barra de Interacción */}
      <View style={styles.footer}>
        {/* Selector de Reacción Rápida */}
        <View style={styles.quickReactionsBar}>
          {QUICK_REACTION_EMOJIS.map((emoji) => {
            const isSelected = reactionsMap[emoji]?.reactedByMe;
            return (
              <TouchableOpacity
                key={emoji}
                style={[styles.quickEmojiBtn, isSelected && styles.quickEmojiBtnActive]}
                onPress={() => onReact && onReact(note.id, emoji)}
                activeOpacity={0.7}
              >
                <Text style={styles.quickEmojiText}>{emoji}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Botón de Comentarios */}
        <TouchableOpacity style={styles.commentBtn} onPress={() => onOpenComments(note)} activeOpacity={0.7}>
          <Text style={styles.commentIcon}>💬</Text>
          <Text style={styles.commentBtnText}>Comentarios</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const getStyles = (colors: ThemeColors, isDark: boolean) =>
  StyleSheet.create({
    card: {
      backgroundColor: colors.card,
      borderRadius: BorderRadius.xl,
      borderWidth: 1,
      borderColor: colors.cardBorder,
      overflow: 'hidden',
      marginBottom: 16,
      ...Shadows.medium,
    },
    cardPinned: {
      borderColor: colors.primary,
      borderWidth: 1.5,
    },
    pinnedBanner: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      backgroundColor: isDark ? '#2D1624' : '#FFF0F5',
      paddingHorizontal: 16,
      paddingVertical: 6,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    pinnedBannerIcon: {
      fontSize: 12,
    },
    pinnedBannerText: {
      color: colors.primary,
      fontSize: 11,
      fontWeight: '700',
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 16,
      paddingVertical: 12,
    },
    senderInfo: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
    },
    nameStatusRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    avatar: {
      width: 38,
      height: 38,
      borderRadius: 19,
      alignItems: 'center',
      justifyContent: 'center',
    },
    myAvatar: {
      backgroundColor: isDark ? '#381E2E' : '#FFE4EC',
    },
    partnerAvatar: {
      backgroundColor: isDark ? '#1E2338' : '#EDE9FE',
    },
    avatarText: {
      fontSize: 16,
    },
    senderName: {
      fontSize: 14,
      fontWeight: '700',
      color: colors.text,
    },
    statusBadge: {
      paddingHorizontal: 6,
      paddingVertical: 2,
      borderRadius: 6,
      backgroundColor: colors.backgroundElement,
    },
    statusBadgeSeen: {
      backgroundColor: isDark ? '#1E2D22' : '#DCFCE7',
    },
    statusBadgeText: {
      fontSize: 10,
      fontWeight: '600',
      color: colors.textSecondary,
    },
    dateText: {
      fontSize: 11,
      color: colors.textSecondary,
      marginTop: 2,
    },
    topActions: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    actionIconBtn: {
      width: 30,
      height: 30,
      borderRadius: 8,
      backgroundColor: colors.backgroundElement,
      alignItems: 'center',
      justifyContent: 'center',
    },
    actionIconBtnActive: {
      backgroundColor: isDark ? '#351C2C' : '#FFE4EC',
    },
    actionIconText: {
      fontSize: 14,
    },
    deleteBtn: {
      width: 30,
      height: 30,
      borderRadius: 8,
      backgroundColor: colors.backgroundElement,
      alignItems: 'center',
      justifyContent: 'center',
    },
    deleteText: {
      color: colors.textSecondary,
      fontSize: 12,
      fontWeight: '700',
    },
    titleContainer: {
      paddingHorizontal: 16,
      paddingBottom: 8,
    },
    noteTitle: {
      fontSize: 15,
      fontWeight: '700',
      color: colors.text,
    },
    imageContainer: {
      width: '100%',
      aspectRatio: 1,
      backgroundColor: isDark ? '#0D0D11' : '#F4F5F8',
      justifyContent: 'center',
      alignItems: 'center',
    },
    image: {
      width: '100%',
      height: '100%',
    },
    activeReactionsRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 6,
      paddingHorizontal: 16,
      paddingTop: 10,
    },
    reactionPill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      paddingHorizontal: 8,
      paddingVertical: 4,
      borderRadius: 14,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
    },
    reactionPillActive: {
      borderColor: colors.primary,
      backgroundColor: isDark ? '#351C2C' : '#FFE4EC',
    },
    reactionPillEmoji: {
      fontSize: 12,
    },
    reactionPillCount: {
      fontSize: 11,
      fontWeight: '700',
      color: colors.textSecondary,
    },
    reactionPillCountActive: {
      color: colors.primary,
    },
    footer: {
      paddingHorizontal: 14,
      paddingVertical: 10,
      borderTopWidth: 1,
      borderTopColor: colors.separator,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 8,
    },
    quickReactionsBar: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
    },
    quickEmojiBtn: {
      width: 32,
      height: 32,
      borderRadius: 16,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.backgroundElement,
    },
    quickEmojiBtnActive: {
      backgroundColor: isDark ? '#3D1C2F' : '#FFD9E4',
      transform: [{ scale: 1.15 }],
    },
    quickEmojiText: {
      fontSize: 15,
    },
    commentBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      backgroundColor: colors.backgroundElement,
      paddingHorizontal: 12,
      paddingVertical: 7,
      borderRadius: BorderRadius.md,
    },
    commentIcon: {
      fontSize: 13,
    },
    commentBtnText: {
      color: colors.text,
      fontSize: 12,
      fontWeight: '600',
    },
  });
