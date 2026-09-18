import { supabase } from '@/service/supabase';
import {
  Note,
  Comment,
  NoteReaction,
  CoupleMilestone,
  CouplePalette,
  AppNotification,
  DrawingStatus,
} from '@/types/database';

export const notesService = {
  // ----------------------------------------------------------------------------
  // 1. NOTAS
  // ----------------------------------------------------------------------------
  async getNotes(coupleId: string): Promise<{ data: Note[] | null; error: any }> {
    try {
      const { data, error } = await supabase
        .from('notes')
        .select(`
          *,
          sender_profile:profiles!notes_sender_id_fkey(id, email, display_name, avatar_url),
          reactions:note_reactions(
            id,
            note_id,
            user_id,
            reaction_type,
            position_x,
            position_y,
            created_at,
            user_profile:profiles!note_reactions_user_id_fkey(id, display_name, avatar_url)
          )
        `)
        .eq('couple_id', coupleId)
        .order('is_pinned', { ascending: false })
        .order('created_at', { ascending: false });

      return { data: data as Note[], error };
    } catch (e) {
      return { data: null, error: e };
    }
  },

  async createNote({
    coupleId,
    senderId,
    imageUrl,
    vectorData,
    backgroundImageUrl,
    title,
    canvasWidth,
    canvasHeight,
  }: {
    coupleId: string;
    senderId: string;
    imageUrl: string;
    vectorData: any;
    backgroundImageUrl?: string | null;
    title?: string | null;
    canvasWidth?: number | null;
    canvasHeight?: number | null;
  }): Promise<{ data: Note | null; error: any }> {
    try {
      const { data, error } = await supabase
        .from('notes')
        .insert([
          {
            couple_id: coupleId,
            sender_id: senderId,
            image_url: imageUrl,
            vector_data: vectorData,
            background_image_url: backgroundImageUrl || null,
            title: title || null,
            canvas_width: canvasWidth || null,
            canvas_height: canvasHeight || null,
            status: 'sent',
            version: 2,
          },
        ])
        .select(`
          *,
          sender_profile:profiles!notes_sender_id_fkey(id, email, display_name, avatar_url)
        `)
        .single();

      return { data: data as Note, error };
    } catch (e) {
      return { data: null, error: e };
    }
  },

  async markNoteAsSeen(noteId: string): Promise<{ error: any }> {
    try {
      const { error } = await supabase
        .from('notes')
        .update({
          status: 'seen',
          seen_at: new Date().toISOString(),
        })
        .eq('id', noteId)
        .is('seen_at', null);
      return { error };
    } catch (e) {
      return { error: e };
    }
  },

  async toggleFavorite(noteId: string, isFavorite: boolean): Promise<{ error: any }> {
    try {
      const { error } = await supabase
        .from('notes')
        .update({ is_favorite: isFavorite })
        .eq('id', noteId);
      return { error };
    } catch (e) {
      return { error: e };
    }
  },

  async togglePin(noteId: string, isPinned: boolean): Promise<{ error: any }> {
    try {
      const { error } = await supabase
        .from('notes')
        .update({ is_pinned: isPinned })
        .eq('id', noteId);
      return { error };
    } catch (e) {
      return { error: e };
    }
  },

  async uploadDrawingImage(coupleId: string, base64Data: string): Promise<string | null> {
    try {
      const isSvg = base64Data.includes('image/svg') || base64Data.includes('<svg');
      const ext = isSvg ? 'svg' : 'png';
      const contentType = isSvg ? 'image/svg+xml' : 'image/png';
      const filename = `${coupleId}/${Date.now()}_${Math.random().toString(36).substring(2, 8)}.${ext}`;

      const cleanBase64 = base64Data.replace(/^data:[^;]+;base64,/, '');

      // Convert base64 to Uint8Array for Supabase Storage
      const byteCharacters = atob(cleanBase64);
      const byteNumbers = new Array(byteCharacters.length);
      for (let i = 0; i < byteCharacters.length; i++) {
        byteNumbers[i] = byteCharacters.charCodeAt(i);
      }
      const byteArray = new Uint8Array(byteNumbers);

      const { data, error } = await supabase.storage
        .from('drawings')
        .upload(filename, byteArray, {
          contentType,
          upsert: false,
        });

      if (error) {
        console.error('Storage upload error:', error);
        return null;
      }

      // Get signed URL (valid for 1 year) or public URL
      const { data: signedData } = await supabase.storage
        .from('drawings')
        .createSignedUrl(data.path, 60 * 60 * 24 * 365);

      return signedData?.signedUrl || data.path;
    } catch (err) {
      console.error('Error uploading drawing:', err);
      return null;
    }
  },

  async deleteNote(noteId: string): Promise<{ error: any }> {
    const { error } = await supabase.from('notes').delete().eq('id', noteId);
    return { error };
  },

  // ----------------------------------------------------------------------------
  // 2. REACCIONES
  // ----------------------------------------------------------------------------
  async addReaction({
    noteId,
    userId,
    reactionType,
    posX,
    posY,
  }: {
    noteId: string;
    userId: string;
    reactionType: string;
    posX?: number | null;
    posY?: number | null;
  }): Promise<{ data: NoteReaction | null; error: any }> {
    try {
      const { data, error } = await supabase
        .from('note_reactions')
        .insert([
          {
            note_id: noteId,
            user_id: userId,
            reaction_type: reactionType,
            position_x: posX || null,
            position_y: posY || null,
          },
        ])
        .select()
        .single();
      return { data: data as NoteReaction, error };
    } catch (e) {
      return { data: null, error: e };
    }
  },

  async removeReaction(reactionId: string): Promise<{ error: any }> {
    const { error } = await supabase.from('note_reactions').delete().eq('id', reactionId);
    return { error };
  },

  // ----------------------------------------------------------------------------
  // 3. HITOS Y RECUERDOS (MILESTONES)
  // ----------------------------------------------------------------------------
  async getMilestones(coupleId: string): Promise<{ data: CoupleMilestone[] | null; error: any }> {
    try {
      const { data, error } = await supabase
        .from('couple_milestones')
        .select(`
          *,
          pinned_note:notes(*)
        `)
        .eq('couple_id', coupleId)
        .order('event_date', { ascending: true });

      return { data: data as CoupleMilestone[], error };
    } catch (e) {
      return { data: null, error: e };
    }
  },

  async createMilestone({
    coupleId,
    title,
    eventDate,
    icon,
    pinnedNoteId,
  }: {
    coupleId: string;
    title: string;
    eventDate: string;
    icon?: string;
    pinnedNoteId?: string | null;
  }): Promise<{ data: CoupleMilestone | null; error: any }> {
    try {
      const { data, error } = await supabase
        .from('couple_milestones')
        .insert([
          {
            couple_id: coupleId,
            title,
            event_date: eventDate,
            icon: icon || '💖',
            pinned_note_id: pinnedNoteId || null,
          },
        ])
        .select()
        .single();
      return { data: data as CoupleMilestone, error };
    } catch (e) {
      return { data: null, error: e };
    }
  },

  // ----------------------------------------------------------------------------
  // 4. PALETAS COMPARTIDAS
  // ----------------------------------------------------------------------------
  async getCouplePalettes(coupleId: string): Promise<{ data: CouplePalette[] | null; error: any }> {
    try {
      const { data, error } = await supabase
        .from('couple_palettes')
        .select('*')
        .eq('couple_id', coupleId)
        .order('created_at', { ascending: false });
      return { data: data as CouplePalette[], error };
    } catch (e) {
      return { data: null, error: e };
    }
  },

  async saveCouplePalette({
    coupleId,
    paletteName,
    colorHexCodes,
    createdBy,
  }: {
    coupleId: string;
    paletteName: string;
    colorHexCodes: string[];
    createdBy?: string;
  }): Promise<{ data: CouplePalette | null; error: any }> {
    try {
      const { data, error } = await supabase
        .from('couple_palettes')
        .insert([
          {
            couple_id: coupleId,
            palette_name: paletteName,
            color_hex_codes: colorHexCodes,
            created_by: createdBy || null,
          },
        ])
        .select()
        .single();
      return { data: data as CouplePalette, error };
    } catch (e) {
      return { data: null, error: e };
    }
  },

  // ----------------------------------------------------------------------------
  // 5. PRESENCIA EN VIVO (DRAWING STATUS)
  // ----------------------------------------------------------------------------
  async updateDrawingPresence(userId: string, status: DrawingStatus): Promise<{ error: any }> {
    try {
      const { error } = await supabase
        .from('profiles')
        .update({
          drawing_status: status,
          last_active_at: new Date().toISOString(),
        })
        .eq('id', userId);
      return { error };
    } catch (e) {
      return { error: e };
    }
  },

  // ----------------------------------------------------------------------------
  // 6. NOTIFICACIONES
  // ----------------------------------------------------------------------------
  async getNotifications(userId: string): Promise<{ data: AppNotification[] | null; error: any }> {
    try {
      const { data, error } = await supabase
        .from('notifications')
        .select(`
          *,
          actor_profile:profiles!notifications_actor_id_fkey(id, display_name, avatar_url)
        `)
        .eq('user_id', userId)
        .order('created_at', { ascending: false });
      return { data: data as AppNotification[], error };
    } catch (e) {
      return { data: null, error: e };
    }
  },

  async markNotificationAsRead(notificationId: string): Promise<{ error: any }> {
    const { error } = await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('id', notificationId);
    return { error };
  },

  // ----------------------------------------------------------------------------
  // 7. REALTIME SUSCRIPCIONES
  // ----------------------------------------------------------------------------
  subscribeToCoupleNotes(coupleId: string, onUpdate: () => void) {
    const channel = supabase
      .channel(`notes_channel_${coupleId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'notes',
          filter: `couple_id=eq.${coupleId}`,
        },
        () => {
          onUpdate();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  },
};
