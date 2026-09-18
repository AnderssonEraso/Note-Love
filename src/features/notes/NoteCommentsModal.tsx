import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  Modal,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  TextInput,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Comment, Note } from '@/types/database';
import { commentsService } from '@/service/commentsService';
import { useAuth } from '@/context/AuthContext';
import { useThemedStyles } from '@/hooks/use-theme';
import { useAppTheme } from '@/context/ThemeContext';
import { Colors, Spacing, BorderRadius, Shadows, ThemeColors } from '@/constants/theme';

interface NoteCommentsModalProps {
  note: Note | null;
  visible: boolean;
  onClose: () => void;
}

export const NoteCommentsModal: React.FC<NoteCommentsModalProps> = ({ note, visible, onClose }) => {
  const { user } = useAuth();
  const { colors, isDark } = useAppTheme();
  const styles = useThemedStyles(getStyles);

  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(false);
  const [newComment, setNewComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadComments = async (noteId: string) => {
    setLoading(true);
    const { data } = await commentsService.getComments(noteId);
    if (data) setComments(data);
    setLoading(false);
  };

  useEffect(() => {
    if (note && visible) {
      loadComments(note.id);

      const unsubscribe = commentsService.subscribeToComments(note.id, () => {
        loadComments(note.id);
      });

      return () => {
        unsubscribe();
      };
    }
  }, [note, visible]);

  const handleSend = async () => {
    if (!newComment.trim() || !note || !user) return;

    setSubmitting(true);
    const { error } = await commentsService.addComment({
      noteId: note.id,
      senderId: user.id,
      content: newComment.trim(),
    });

    if (!error) {
      setNewComment('');
      loadComments(note.id);
    }
    setSubmitting(false);
  };

  const QUICK_REACTIONS = ['❤️', '🥺', '✨', '🥰', '🔥', '💋'];

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.backdrop}
      >
        <View style={styles.modalContent}>
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerInfo}>
              <Text style={styles.title}>Comentarios & Reacciones</Text>
              <Text style={styles.subtitle}>
                {comments.length} {comments.length === 1 ? 'mensaje' : 'mensajes'}
              </Text>
            </View>
            <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
              <Text style={styles.closeBtnText}>✕</Text>
            </TouchableOpacity>
          </View>

          {/* Comments List */}
          {loading && comments.length === 0 ? (
            <View style={styles.centerContainer}>
              <ActivityIndicator color={colors.primary} />
            </View>
          ) : (
            <FlatList
              data={comments}
              keyExtractor={(item) => item.id}
              contentContainerStyle={styles.listContent}
              ListEmptyComponent={
                <View style={styles.emptyContainer}>
                  <Text style={styles.emptyIcon}>💭</Text>
                  <Text style={styles.emptyText}>Sé el primero en dejar un mensajito de amor</Text>
                </View>
              }
              renderItem={({ item }) => {
                const isMe = item.sender_id === user?.id;
                return (
                  <View style={[styles.bubbleWrapper, isMe ? styles.myBubbleWrapper : styles.partnerBubbleWrapper]}>
                    <View style={[styles.bubble, isMe ? styles.myBubble : styles.partnerBubble]}>
                      <Text style={[styles.senderName, isMe ? styles.mySenderName : styles.partnerSenderName]}>
                        {isMe ? 'Tú' : item.sender_profile?.display_name || 'Tu pareja'}
                      </Text>
                      <Text style={[styles.commentText, !isMe && { color: colors.text }]}>{item.content}</Text>
                      <Text style={[styles.timeText, !isMe && { color: colors.textSecondary }]}>
                        {new Date(item.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </Text>
                    </View>
                  </View>
                );
              }}
            />
          )}

          {/* Quick Reaction Bar */}
          <View style={styles.quickBar}>
            {QUICK_REACTIONS.map((emoji) => (
              <TouchableOpacity
                key={emoji}
                style={styles.reactionBtn}
                onPress={() => setNewComment((prev) => prev + emoji)}
              >
                <Text style={styles.reactionEmoji}>{emoji}</Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Input Bar */}
          <View style={styles.inputBar}>
            <TextInput
              style={styles.input}
              placeholder="Escribe un comentario..."
              placeholderTextColor={colors.inputPlaceholder}
              value={newComment}
              onChangeText={setNewComment}
              multiline
            />
            <TouchableOpacity
              style={[styles.sendBtn, (!newComment.trim() || submitting) && styles.disabledBtn]}
              onPress={handleSend}
              disabled={!newComment.trim() || submitting}
            >
              {submitting ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text style={styles.sendBtnText}>Enviar</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const getStyles = (colors: ThemeColors, isDark: boolean) =>
  StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: colors.backdrop,
    justifyContent: 'flex-end' as const,
  },
  modalContent: {
    backgroundColor: colors.card,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    maxHeight: '80%' as const,
    minHeight: '50%' as const,
    paddingBottom: Platform.OS === 'ios' ? 34 : 20,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    ...(isDark ? {} : Shadows.medium),
  },
  header: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.separator,
  },
  headerInfo: {
    gap: 2,
  },
  title: {
    fontSize: 16,
    fontWeight: '700' as const,
    color: colors.text,
  },
  subtitle: {
    fontSize: 12,
    color: colors.textSecondary,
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
  centerContainer: {
    flex: 1,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    padding: 30,
  },
  listContent: {
    padding: 16,
    gap: 12,
  },
  emptyContainer: {
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    paddingVertical: 40,
    gap: 8,
  },
  emptyIcon: {
    fontSize: 32,
  },
  emptyText: {
    color: colors.textSecondary,
    fontSize: 13,
    textAlign: 'center' as const,
  },
  bubbleWrapper: {
    flexDirection: 'row' as const,
    width: '100%' as const,
  },
  myBubbleWrapper: {
    justifyContent: 'flex-end' as const,
  },
  partnerBubbleWrapper: {
    justifyContent: 'flex-start' as const,
  },
  bubble: {
    maxWidth: '78%' as const,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 4,
  },
  myBubble: {
    backgroundColor: colors.primary,
    borderBottomRightRadius: 4,
    ...Shadows.glow(colors.primary),
  },
  partnerBubble: {
    backgroundColor: colors.backgroundElement,
    borderBottomLeftRadius: 4,
  },
  senderName: {
    fontSize: 11,
    fontWeight: '700' as const,
  },
  mySenderName: {
    color: '#FFE4EC',
  },
  partnerSenderName: {
    color: colors.primary,
  },
  commentText: {
    color: '#FFFFFF',
    fontSize: 14,
    lineHeight: 19,
  },
  timeText: {
    color: 'rgba(255, 255, 255, 0.7)',
    fontSize: 10,
    alignSelf: 'flex-end' as const,
  },
  quickBar: {
    flexDirection: 'row' as const,
    paddingHorizontal: 16,
    paddingTop: 8,
    gap: 8,
  },
  reactionBtn: {
    backgroundColor: colors.backgroundElement,
    borderRadius: 16,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  reactionEmoji: {
    fontSize: 16,
  },
  inputBar: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    paddingHorizontal: 16,
    paddingTop: 8,
    gap: 8,
  },
  input: {
    flex: 1,
    backgroundColor: colors.inputBackground,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 10,
    color: colors.text,
    fontSize: 14,
    maxHeight: 80,
  },
  sendBtn: {
    backgroundColor: colors.primary,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  disabledBtn: {
    opacity: 0.5,
  },
  sendBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700' as const,
  },
});
