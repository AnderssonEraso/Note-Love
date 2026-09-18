import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Modal,
  Platform,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '@/context/AuthContext';
import { useAppTheme } from '@/context/ThemeContext';
import { useThemedStyles } from '@/hooks/use-theme';
import { AuthScreen } from '@/features/auth/AuthScreen';
import { PairingScreen } from '@/features/pairing/PairingScreen';
import { NoteCanvas } from '@/features/canvas/NoteCanvas';
import { NoteCard } from '@/features/notes/NoteCard';
import { NoteCommentsModal } from '@/features/notes/NoteCommentsModal';
import { notesService } from '@/service/notesService';
import { Note } from '@/types/database';
import { Colors, ThemeColors, Spacing, BorderRadius, Typography, Shadows } from '@/constants/theme';

export default function HomeScreen() {
  const { session, user, profile, partnerProfile, couple, loading, signOut, refreshData } = useAuth();
  const { colors, isDark } = useAppTheme();
  const styles = useThemedStyles(getStyles);
  
  const [notes, setNotes] = useState<Note[]>([]);
  const [loadingNotes, setLoadingNotes] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [isCanvasOpen, setIsCanvasOpen] = useState(false);
  const [isSavingNote, setIsSavingNote] = useState(false);
  const [selectedNoteForComments, setSelectedNoteForComments] = useState<Note | null>(null);

  const loadNotes = useCallback(async (showIndicator = true) => {
    if (!couple?.id) return;
    if (showIndicator) setLoadingNotes(true);

    const { data, error } = await notesService.getNotes(couple.id);
    if (data) {
      setNotes(data);
    } else if (error) {
      console.error('Error fetching notes:', error);
    }

    if (showIndicator) setLoadingNotes(false);
  }, [couple?.id]);

  useEffect(() => {
    if (couple?.id) {
      loadNotes();

      // Realtime subscription for notes
      const unsubscribe = notesService.subscribeToCoupleNotes(couple.id, () => {
        loadNotes(false);
      });

      return () => {
        unsubscribe();
      };
    }
  }, [couple?.id, loadNotes]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await refreshData();
    await loadNotes(false);
    setRefreshing(false);
  };

  const handleSaveDrawing = async ({
    base64Png,
    vectorData,
    backgroundImageUrl,
  }: {
    base64Png: string;
    vectorData: any;
    backgroundImageUrl?: string | null;
  }) => {
    if (!couple?.id || !user?.id) return;

    setIsSavingNote(true);
    try {
      // 1. Upload snapshot image to Supabase Storage
      const uploadedUrl = await notesService.uploadDrawingImage(couple.id, base64Png);

      if (!uploadedUrl) {
        const err = 'No se pudo subir el dibujo a Supabase Storage.';
        if (Platform.OS === 'web') window.alert(err);
        else Alert.alert('Error', err);
        setIsSavingNote(false);
        return;
      }

      // 2. Insert record in notes table
      const { error } = await notesService.createNote({
        coupleId: couple.id,
        senderId: user.id,
        imageUrl: uploadedUrl,
        vectorData,
        backgroundImageUrl,
      });

      if (error) {
        if (Platform.OS === 'web') window.alert('Error al guardar la nota: ' + error.message);
        else Alert.alert('Error', error.message);
      } else {
        setIsCanvasOpen(false);
        loadNotes(false);
      }
    } catch (e: any) {
      console.error('Error saving note:', e);
    } finally {
      setIsSavingNote(false);
    }
  };

  const handleDeleteNote = async (noteId: string) => {
    const { error } = await notesService.deleteNote(noteId);
    if (!error) {
      setNotes((prev) => prev.filter((n) => n.id !== noteId));
    }
  };

  const handleTogglePin = async (noteId: string, isPinned: boolean) => {
    setNotes((prev) =>
      prev.map((n) => (n.id === noteId ? { ...n, is_pinned: isPinned } : n))
    );
    await notesService.togglePin(noteId, isPinned);
    loadNotes(false);
  };

  const handleToggleFavorite = async (noteId: string, isFavorite: boolean) => {
    setNotes((prev) =>
      prev.map((n) => (n.id === noteId ? { ...n, is_favorite: isFavorite } : n))
    );
    await notesService.toggleFavorite(noteId, isFavorite);
  };

  const handleReact = async (noteId: string, emoji: string) => {
    if (!user?.id) return;
    await notesService.addReaction({
      noteId,
      userId: user.id,
      reactionType: emoji,
    });
    loadNotes(false);
  };

  const handleOpenCanvas = () => {
    if (user?.id) {
      notesService.updateDrawingPresence(user.id, 'drawing');
    }
    setIsCanvasOpen(true);
  };

  const handleCloseCanvas = () => {
    if (user?.id) {
      notesService.updateDrawingPresence(user.id, 'idle');
    }
    setIsCanvasOpen(false);
  };

  // 1. Loading Global State
  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.loadingText}>Cargando NoteLove...</Text>
      </View>
    );
  }

  // 2. Unauthenticated State
  if (!session || !user) {
    return <AuthScreen />;
  }

  // 3. Unpaired State
  if (!profile?.partner_id || !couple) {
    return <PairingScreen />;
  }

  const streakCount = couple.streak_count || 0;
  const isPartnerDrawing = partnerProfile?.drawing_status === 'drawing';

  // 4. Main Feed & Studio (Paired)
  return (
    <SafeAreaView style={styles.container}>
      {/* Top Header */}
      <View style={styles.header}>
        <View style={styles.coupleMeta}>
          <View style={styles.heartIndicator}>
            <Text style={styles.heartEmoji}>💖</Text>
          </View>
          <View>
            <Text style={styles.coupleTitle}>
              {profile?.display_name || 'Tú'} & {partnerProfile?.display_name || 'Tu Amor'}
            </Text>
            <View style={styles.headerSubRow}>
              <Text style={styles.coupleSubtitle}>Juntos en NoteLove</Text>
              {streakCount > 0 && (
                <View style={styles.streakBadge}>
                  <Text style={styles.streakBadgeText}>🔥 {streakCount} {streakCount === 1 ? 'día' : 'días'}</Text>
                </View>
              )}
            </View>
          </View>
        </View>

        <TouchableOpacity style={styles.logoutBtn} onPress={signOut}>
          <Text style={styles.logoutText}>Salir</Text>
        </TouchableOpacity>
      </View>

      {/* Live Drawing Presence Banner */}
      {isPartnerDrawing && (
        <View style={styles.presenceBanner}>
          <Text style={styles.presencePulseIcon}>🎨</Text>
          <Text style={styles.presenceText}>
            ¡{partnerProfile?.display_name || 'Tu pareja'} está dibujando una nota ahora mismo!
          </Text>
        </View>
      )}

      {/* Action Banner to Draw */}
      <View style={styles.drawBanner}>
        <View style={styles.drawBannerInfo}>
          <Text style={styles.drawBannerTitle}>¿Qué le quieres decir hoy?</Text>
          <Text style={styles.drawBannerSubtitle}>Dibuja un recuerdo o escribe un mensaje con amor</Text>
        </View>
        <TouchableOpacity style={styles.createBtn} onPress={handleOpenCanvas}>
          <Text style={styles.createBtnText}>🎨 Dibujar</Text>
        </TouchableOpacity>
      </View>

      {/* Feed of Notes */}
      {loadingNotes && notes.length === 0 ? (
        <View style={styles.centerFeed}>
          <ActivityIndicator color={colors.primary} size="small" />
          <Text style={styles.loadingNotesText}>Cargando notas...</Text>
        </View>
      ) : (
        <FlatList
          data={notes}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.feedContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              tintColor={colors.primary}
              colors={[colors.primary]}
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyFeed}>
              <Text style={styles.emptyFeedIcon}>💌</Text>
              <Text style={styles.emptyFeedTitle}>Aún no hay notas compartidas</Text>
              <Text style={styles.emptyFeedSubtitle}>
                Sé el primero en enviar un dibujo o nota de amor para inaugurar su espacio.
              </Text>
              <TouchableOpacity
                style={styles.emptyCreateBtn}
                onPress={handleOpenCanvas}
              >
                <Text style={styles.emptyCreateBtnText}>✨ Crear Primera Nota</Text>
              </TouchableOpacity>
            </View>
          }
          renderItem={({ item }) => (
            <NoteCard
              note={item}
              currentUserId={user.id}
              onOpenComments={(n) => setSelectedNoteForComments(n)}
              onDelete={handleDeleteNote}
              onTogglePin={handleTogglePin}
              onToggleFavorite={handleToggleFavorite}
              onReact={handleReact}
            />
          )}
        />
      )}

      {/* Canvas Modal */}
      <Modal
        visible={isCanvasOpen}
        animationType="slide"
        presentationStyle="fullScreen"
        onRequestClose={handleCloseCanvas}
      >
        <NoteCanvas
          onSave={handleSaveDrawing}
          onCancel={handleCloseCanvas}
          isSaving={isSavingNote}
        />
      </Modal>

      {/* Comments & Reactions Modal */}
      <NoteCommentsModal
        note={selectedNoteForComments}
        visible={!!selectedNoteForComments}
        onClose={() => setSelectedNoteForComments(null)}
      />
    </SafeAreaView>
  );
}

const getStyles = (colors: ThemeColors, isDark: boolean) =>
  StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  centerContainer: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: 12,
  },
  loadingText: {
    color: colors.textSecondary,
    fontSize: 14,
  },
  header: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSubtle,
    backgroundColor: colors.card,
  },
  coupleMeta: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 10,
  },
  heartIndicator: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: isDark ? '#261320' : '#FFE8EE',
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    borderWidth: 1,
    borderColor: colors.primary,
  },
  heartEmoji: {
    fontSize: 18,
  },
  coupleTitle: {
    fontSize: 16,
    fontWeight: '800' as const,
    color: colors.text,
  },
  headerSubRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 6,
  },
  coupleSubtitle: {
    fontSize: 11,
    color: colors.textSecondary,
  },
  streakBadge: {
    backgroundColor: isDark ? '#36151E' : '#FFE4EC',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.primary,
  },
  streakBadgeText: {
    color: colors.primary,
    fontSize: 10,
    fontWeight: '700' as const,
  },
  presenceBanner: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 8,
    backgroundColor: isDark ? '#2D1424' : '#FFF0F5',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.primary,
  },
  presencePulseIcon: {
    fontSize: 16,
  },
  presenceText: {
    color: colors.primary,
    fontSize: 12,
    fontWeight: '700' as const,
  },
  logoutBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: BorderRadius.sm,
    backgroundColor: colors.backgroundElement,
  },
  logoutText: {
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: '600' as const,
  },
  drawBanner: {
    margin: 16,
    padding: 16,
    borderRadius: BorderRadius.xl,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    ...(isDark ? {} : Shadows.subtle),
  },
  drawBannerInfo: {
    flex: 1,
    paddingRight: 12,
    gap: 2,
  },
  drawBannerTitle: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '700' as const,
  },
  drawBannerSubtitle: {
    color: colors.textSecondary,
    fontSize: 11,
  },
  createBtn: {
    backgroundColor: colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: BorderRadius.md,
    ...Shadows.glow(colors.primary),
  },
  createBtnText: {
    color: '#FFFFFF',
    fontWeight: '700' as const,
    fontSize: 13,
  },
  centerFeed: {
    flex: 1,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: 8,
  },
  loadingNotesText: {
    color: colors.textSecondary,
    fontSize: 13,
  },
  feedContent: {
    paddingHorizontal: 16,
    paddingBottom: 40,
  },
  emptyFeed: {
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    paddingVertical: 60,
    paddingHorizontal: 24,
    gap: 10,
  },
  emptyFeedIcon: {
    fontSize: 48,
  },
  emptyFeedTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '700' as const,
    textAlign: 'center' as const,
  },
  emptyFeedSubtitle: {
    color: colors.textSecondary,
    fontSize: 13,
    textAlign: 'center' as const,
    lineHeight: 18,
  },
  emptyCreateBtn: {
    marginTop: 12,
    backgroundColor: colors.primary,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: BorderRadius.lg,
    ...Shadows.glow(colors.primary),
  },
  emptyCreateBtnText: {
    color: '#FFFFFF',
    fontWeight: '700' as const,
    fontSize: 14,
  },
});
