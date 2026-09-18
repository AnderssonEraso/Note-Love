import { supabase } from '@/service/supabase';
import { Comment } from '@/types/database';

export const commentsService = {
  async getComments(noteId: string): Promise<{ data: Comment[] | null; error: any }> {
    try {
      const { data, error } = await supabase
        .from('comments')
        .select(`
          *,
          sender_profile:profiles!comments_sender_id_fkey(id, email, display_name, avatar_url)
        `)
        .eq('note_id', noteId)
        .order('created_at', { ascending: true });

      return { data: data as Comment[], error };
    } catch (e) {
      return { data: null, error: e };
    }
  },

  async addComment({
    noteId,
    senderId,
    content,
  }: {
    noteId: string;
    senderId: string;
    content: string;
  }): Promise<{ data: Comment | null; error: any }> {
    try {
      const { data, error } = await supabase
        .from('comments')
        .insert([
          {
            note_id: noteId,
            sender_id: senderId,
            content: content.trim(),
          },
        ])
        .select(`
          *,
          sender_profile:profiles!comments_sender_id_fkey(id, email, display_name, avatar_url)
        `)
        .single();

      return { data: data as Comment, error };
    } catch (e) {
      return { data: null, error: e };
    }
  },

  subscribeToComments(noteId: string, onNewComment: () => void) {
    const channel = supabase
      .channel(`comments_channel_${noteId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'comments',
          filter: `note_id=eq.${noteId}`,
        },
        () => {
          onNewComment();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  },
};
