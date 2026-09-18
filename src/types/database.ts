// ==============================================================================
// NOTELOVE - TYPESCRIPT DATABASE & CANVAS DOMAIN DEFINITIONS
// ==============================================================================

export type DrawingStatus = 'idle' | 'drawing' | 'uploading';
export type CoupleStatus = 'active' | 'paused' | 'broken';
export type NoteStatus = 'sent' | 'delivered' | 'seen';
export type TemplateCategory = 'games' | 'love' | 'daily' | 'dates' | 'custom';
export type AlbumCategory = 'trips' | 'dates' | 'anniversary' | 'special' | 'fun' | 'custom';

export type NotificationType =
  | 'new_note'
  | 'note_seen'
  | 'new_comment'
  | 'streak_alert'
  | 'milestone_reminder'
  | 'reaction_added';

// ------------------------------------------------------------------------------
// 1. Dominio de Perfil y Presencia
// ------------------------------------------------------------------------------
export interface Profile {
  id: string;
  email: string;
  display_name: string | null;
  avatar_url: string | null;
  partner_id: string | null;
  pairing_code: string;
  push_token: string | null;
  drawing_status?: DrawingStatus;
  last_active_at?: string;
  created_at: string;
  updated_at: string;
}

// ------------------------------------------------------------------------------
// 2. Dominio de Pareja y Relación
// ------------------------------------------------------------------------------
export interface Couple {
  id: string;
  user_one: string;
  user_two: string;
  anniversary_date?: string | null;
  status: CoupleStatus;
  streak_count: number;
  last_interaction_at?: string | null;
  timezone?: string;
  created_at: string;
}

export interface CoupleMilestone {
  id: string;
  couple_id: string;
  title: string;
  event_date: string;
  icon: string;
  pinned_note_id?: string | null;
  created_at: string;
  pinned_note?: Note;
}

// ------------------------------------------------------------------------------
// 3. Dominio de Notas y Dibujo Avanzado
// ------------------------------------------------------------------------------
export interface Note {
  id: string;
  couple_id: string;
  sender_id: string;
  image_url: string;
  title?: string | null;
  canvas_width?: number | null;
  canvas_height?: number | null;
  thumbnail_url?: string | null;
  status: NoteStatus;
  seen_at?: string | null;
  is_favorite: boolean;
  is_pinned: boolean;
  audio_note_url?: string | null;
  expires_at?: string | null;
  version: number;
  vector_data: {
    strokes?: CanvasStroke[];
    layers?: CanvasLayer[];
    backgroundColor?: string;
    backgroundImage?: {
      uri: string;
      opacity?: number;
    } | null;
    dimensions?: {
      width: number;
      height: number;
    };
    version?: number;
    createdAt?: string;
  };
  background_image_url?: string | null;
  created_at: string;
  sender_profile?: Profile;
  comments_count?: number;
  reactions?: NoteReaction[];
}

export interface NoteTemplate {
  id: string;
  title: string;
  category: TemplateCategory;
  template_svg_url?: string | null;
  background_url?: string | null;
  is_premium: boolean;
  is_system: boolean;
  created_at: string;
}

// ------------------------------------------------------------------------------
// 4. Dominio de Álbumes y Libros de Recuerdos (Flipbook)
// ------------------------------------------------------------------------------
export interface Album {
  id: string;
  couple_id: string;
  title: string;
  description?: string | null;
  cover_image_url?: string | null;
  category: AlbumCategory;
  theme_color: string;
  icon: string;
  created_by?: string | null;
  created_at: string;
  updated_at: string;
  pages_count?: number;
  pages?: AlbumPage[];
}

export interface AlbumPage {
  id: string;
  album_id: string;
  image_url: string;
  title?: string | null;
  caption?: string | null;
  mini_drawing_svg?: string | null;
  page_number: number;
  location?: string | null;
  date_taken?: string | null;
  created_by?: string | null;
  created_at: string;
}

// ------------------------------------------------------------------------------
// 5. Dominio de Interacción y Reacciones
// ------------------------------------------------------------------------------
export interface Comment {
  id: string;
  note_id: string;
  sender_id: string;
  content: string;
  parent_comment_id?: string | null;
  drawing_reply_url?: string | null;
  created_at: string;
  updated_at?: string;
  sender_profile?: Profile;
  replies?: Comment[];
}

export interface NoteReaction {
  id: string;
  note_id: string;
  user_id: string;
  reaction_type: string; // Emoji ('❤️', '🔥') o identificador de sticker
  position_x?: number | null; // Coordenada relativa % (0-100)
  position_y?: number | null; // Coordenada relativa % (0-100)
  created_at: string;
  user_profile?: Profile;
}

// ------------------------------------------------------------------------------
// 6. Personalización, Pinceles, Paletas y Stickers
// ------------------------------------------------------------------------------
export interface CouplePalette {
  id: string;
  couple_id: string;
  palette_name: string;
  color_hex_codes: string[]; // ["#FF2E63", "#A855F7", ...]
  created_by?: string | null;
  created_at: string;
}

export interface SharedSticker {
  id: string;
  couple_id: string;
  sticker_url: string;
  created_by?: string | null;
  created_at: string;
}

// ------------------------------------------------------------------------------
// 7. Notificaciones
// ------------------------------------------------------------------------------
export interface AppNotification {
  id: string;
  user_id: string;
  actor_id?: string | null;
  type: NotificationType;
  reference_id?: string | null;
  is_read: boolean;
  created_at: string;
  actor_profile?: Profile;
}

// ------------------------------------------------------------------------------
// 8. Tipos del Motor Gráfico / Canvas
// ------------------------------------------------------------------------------
export interface CanvasPoint {
  x: number;
  y: number;
}

export type BrushType =
  | 'pen'
  | 'brush'
  | 'highlighter'
  | 'glow'
  | 'calligraphy'
  | 'heart'
  | 'eraser';

export interface CanvasLayer {
  id: string;
  name: string;
  visible: boolean;
  opacity: number;
  locked?: boolean;
}

export interface CanvasStroke {
  id: string;
  points: CanvasPoint[];
  color: string;
  size: number;
  isEraser?: boolean;
  opacity?: number;
  brushType?: BrushType;
  layerId?: string;
}
