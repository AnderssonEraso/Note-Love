-- ==============================================================================
-- MIGRATION: 20260918000000_enhanced_schema.sql
-- NOTELOVE - ENHANCED DOMAINS: RELATIONSHIPS, ADVANCED DRAWINGS,
-- REACTIONS, PALETTES, STICKERS, MILESTONES & NOTIFICATIONS
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. DOMINIO DE PAREJA Y RELACIÓN
-- ------------------------------------------------------------------------------

-- A) Mejoras a la tabla existente: couples
ALTER TABLE public.couples
  ADD COLUMN IF NOT EXISTS anniversary_date DATE,
  ADD COLUMN IF NOT EXISTS status VARCHAR(20) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'paused', 'broken')),
  ADD COLUMN IF NOT EXISTS streak_count INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS last_interaction_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS timezone TEXT DEFAULT 'UTC';

-- B) Nueva tabla: couple_milestones (Hitos y Recuerdos conmemorativos)
CREATE TABLE IF NOT EXISTS public.couple_milestones (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    couple_id UUID NOT NULL REFERENCES public.couples(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    event_date DATE NOT NULL,
    icon TEXT NOT NULL DEFAULT '💖',
    pinned_note_id UUID REFERENCES public.notes(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- Índices para couple_milestones
CREATE INDEX IF NOT EXISTS idx_couple_milestones_couple_id ON public.couple_milestones(couple_id, event_date ASC);

-- ------------------------------------------------------------------------------
-- 2. DOMINIO DE NOTAS Y DIBUJO AVANZADO
-- ------------------------------------------------------------------------------

-- A) Mejoras a la tabla existente: notes
ALTER TABLE public.notes
  ADD COLUMN IF NOT EXISTS title TEXT,
  ADD COLUMN IF NOT EXISTS canvas_width NUMERIC,
  ADD COLUMN IF NOT EXISTS canvas_height NUMERIC,
  ADD COLUMN IF NOT EXISTS thumbnail_url TEXT,
  ADD COLUMN IF NOT EXISTS status VARCHAR(20) NOT NULL DEFAULT 'sent' CHECK (status IN ('sent', 'delivered', 'seen')),
  ADD COLUMN IF NOT EXISTS seen_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS is_favorite BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS is_pinned BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS audio_note_url TEXT,
  ADD COLUMN IF NOT EXISTS expires_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS version INTEGER NOT NULL DEFAULT 2;

-- Índices para búsquedas optimizadas en notes
CREATE INDEX IF NOT EXISTS idx_notes_status ON public.notes(couple_id, status);
CREATE INDEX IF NOT EXISTS idx_notes_pinned_favorite ON public.notes(couple_id, is_pinned, is_favorite);

-- B) Nueva tabla: note_templates (Lienzos y Plantillas prediseñadas)
CREATE TABLE IF NOT EXISTS public.note_templates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title TEXT NOT NULL,
    category VARCHAR(30) NOT NULL DEFAULT 'love' CHECK (category IN ('games', 'love', 'daily', 'dates', 'custom')),
    template_svg_url TEXT,
    background_url TEXT,
    is_premium BOOLEAN NOT NULL DEFAULT false,
    is_system BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- Índices para note_templates
CREATE INDEX IF NOT EXISTS idx_note_templates_category ON public.note_templates(category);

-- ------------------------------------------------------------------------------
-- 3. DOMINIO DE INTERACCIÓN Y REACCIONES
-- ------------------------------------------------------------------------------

-- A) Mejoras a la tabla existente: comments
ALTER TABLE public.comments
  ADD COLUMN IF NOT EXISTS parent_comment_id UUID REFERENCES public.comments(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS drawing_reply_url TEXT,
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now());

-- Trigger para updated_at en comments
DROP TRIGGER IF EXISTS set_comments_updated_at ON public.comments;
CREATE TRIGGER set_comments_updated_at
  BEFORE UPDATE ON public.comments
  FOR EACH ROW EXECUTE PROCEDURE public.handle_updated_at();

-- B) Nueva tabla: note_reactions (Reacciones rápidas y estampas sobre el lienzo)
CREATE TABLE IF NOT EXISTS public.note_reactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    note_id UUID NOT NULL REFERENCES public.notes(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    reaction_type TEXT NOT NULL, -- Emoji (e.g. '❤️', '🔥') o ID de sticker
    position_x NUMERIC, -- Coordenada horizontal relativa en % (0 - 100)
    position_y NUMERIC, -- Coordenada vertical relativa en % (0 - 100)
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- Índices para note_reactions
CREATE INDEX IF NOT EXISTS idx_note_reactions_note_id ON public.note_reactions(note_id, created_at ASC);
CREATE INDEX IF NOT EXISTS idx_note_reactions_user_id ON public.note_reactions(user_id);

-- ------------------------------------------------------------------------------
-- 4. PERSONALIZACIÓN, PINCELES Y PALETAS DE LA PAREJA
-- ------------------------------------------------------------------------------

-- A) Nueva tabla: couple_palettes (Paletas de Colores Compartidas)
CREATE TABLE IF NOT EXISTS public.couple_palettes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    couple_id UUID NOT NULL REFERENCES public.couples(id) ON DELETE CASCADE,
    palette_name TEXT NOT NULL,
    color_hex_codes JSONB NOT NULL DEFAULT '[]'::jsonb, -- Array de códigos HEX: ["#FF2E63", "#A855F7", ...]
    created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- Índices para couple_palettes
CREATE INDEX IF NOT EXISTS idx_couple_palettes_couple_id ON public.couple_palettes(couple_id);

-- B) Nueva tabla: shared_stickers (Pegatinas y Recortes Propios Compartidos)
CREATE TABLE IF NOT EXISTS public.shared_stickers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    couple_id UUID NOT NULL REFERENCES public.couples(id) ON DELETE CASCADE,
    sticker_url TEXT NOT NULL,
    created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- Índices para shared_stickers
CREATE INDEX IF NOT EXISTS idx_shared_stickers_couple_id ON public.shared_stickers(couple_id);

-- ------------------------------------------------------------------------------
-- 5. NOTIFICACIONES Y PRESENCIA EN VIVO
-- ------------------------------------------------------------------------------

-- A) Mejoras a la tabla existente: profiles (Presencia en tiempo real)
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS drawing_status VARCHAR(20) NOT NULL DEFAULT 'idle' CHECK (drawing_status IN ('idle', 'drawing', 'uploading')),
  ADD COLUMN IF NOT EXISTS last_active_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now());

-- B) Nueva tabla: notifications (Buzón interno de notificaciones)
CREATE TABLE IF NOT EXISTS public.notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    actor_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    type VARCHAR(40) NOT NULL CHECK (type IN (
      'new_note',
      'note_seen',
      'new_comment',
      'streak_alert',
      'milestone_reminder',
      'reaction_added'
    )),
    reference_id UUID,
    is_read BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- Índices para notifications
CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON public.notifications(user_id, is_read, created_at DESC);

-- ------------------------------------------------------------------------------
-- 6. TRIGGERS AUTOMÁTICOS: RACHAS (STREAKS) E INTERACCIÓN
-- ------------------------------------------------------------------------------

-- Función para actualizar racha e interacción al insertar una nota
CREATE OR REPLACE FUNCTION public.handle_note_streak_update()
RETURNS TRIGGER AS $$
DECLARE
  v_last_interaction TIMESTAMPTZ;
  v_current_streak INTEGER;
  v_hours_diff NUMERIC;
BEGIN
  -- Obtener última interacción y racha actual de la pareja
  SELECT last_interaction_at, streak_count
  INTO v_last_interaction, v_current_streak
  FROM public.couples
  WHERE id = NEW.couple_id;

  IF v_last_interaction IS NULL THEN
    -- Primera nota enviada: inicializar racha en 1
    UPDATE public.couples
    SET streak_count = 1,
        last_interaction_at = NEW.created_at
    WHERE id = NEW.couple_id;
  ELSE
    -- Calcular diferencia en horas
    v_hours_diff := EXTRACT(EPOCH FROM (NEW.created_at - v_last_interaction)) / 3600;

    IF v_hours_diff >= 24 AND v_hours_diff <= 48 THEN
      -- Día consecutivo: incrementar racha
      UPDATE public.couples
      SET streak_count = v_current_streak + 1,
          last_interaction_at = NEW.created_at
      WHERE id = NEW.couple_id;
    ELSIF v_hours_diff > 48 THEN
      -- Se rompió la racha: reiniciar a 1
      UPDATE public.couples
      SET streak_count = 1,
          last_interaction_at = NEW.created_at
      WHERE id = NEW.couple_id;
    ELSE
      -- Nota dentro del mismo día: solo actualizar timestamp sin cambiar racha
      UPDATE public.couples
      SET last_interaction_at = NEW.created_at
      WHERE id = NEW.couple_id;
    END IF;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trigger_on_note_created_update_streak ON public.notes;
CREATE TRIGGER trigger_on_note_created_update_streak
  AFTER INSERT ON public.notes
  FOR EACH ROW EXECUTE PROCEDURE public.handle_note_streak_update();

-- ------------------------------------------------------------------------------
-- 7. ROW LEVEL SECURITY (RLS) POLICIES
-- ------------------------------------------------------------------------------

-- Habilitar RLS en todas las nuevas entidades
ALTER TABLE public.couple_milestones ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.note_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.note_reactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.couple_palettes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shared_stickers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- 7.1 COUPLE MILESTONES POLICIES
DROP POLICY IF EXISTS "couple_milestones_all_policy" ON public.couple_milestones;
CREATE POLICY "couple_milestones_all_policy"
ON public.couple_milestones FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM public.couples
    WHERE couples.id = couple_milestones.couple_id
      AND (couples.user_one = auth.uid() OR couples.user_two = auth.uid())
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.couples
    WHERE couples.id = couple_milestones.couple_id
      AND (couples.user_one = auth.uid() OR couples.user_two = auth.uid())
  )
);

-- 7.2 NOTE TEMPLATES POLICIES (Lectura para todos los usuarios autenticados)
DROP POLICY IF EXISTS "note_templates_select_policy" ON public.note_templates;
CREATE POLICY "note_templates_select_policy"
ON public.note_templates FOR SELECT
TO authenticated
USING (true);

-- 7.3 NOTE REACTIONS POLICIES
DROP POLICY IF EXISTS "note_reactions_select_policy" ON public.note_reactions;
CREATE POLICY "note_reactions_select_policy"
ON public.note_reactions FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.notes
    JOIN public.couples ON couples.id = notes.couple_id
    WHERE notes.id = note_reactions.note_id
      AND (couples.user_one = auth.uid() OR couples.user_two = auth.uid())
  )
);

DROP POLICY IF EXISTS "note_reactions_insert_policy" ON public.note_reactions;
CREATE POLICY "note_reactions_insert_policy"
ON public.note_reactions FOR INSERT
WITH CHECK (
  auth.uid() = user_id AND
  EXISTS (
    SELECT 1 FROM public.notes
    JOIN public.couples ON couples.id = notes.couple_id
    WHERE notes.id = note_reactions.note_id
      AND (couples.user_one = auth.uid() OR couples.user_two = auth.uid())
  )
);

DROP POLICY IF EXISTS "note_reactions_delete_policy" ON public.note_reactions;
CREATE POLICY "note_reactions_delete_policy"
ON public.note_reactions FOR DELETE
USING (auth.uid() = user_id);

-- 7.4 COUPLE PALETTES POLICIES
DROP POLICY IF EXISTS "couple_palettes_all_policy" ON public.couple_palettes;
CREATE POLICY "couple_palettes_all_policy"
ON public.couple_palettes FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM public.couples
    WHERE couples.id = couple_palettes.couple_id
      AND (couples.user_one = auth.uid() OR couples.user_two = auth.uid())
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.couples
    WHERE couples.id = couple_palettes.couple_id
      AND (couples.user_one = auth.uid() OR couples.user_two = auth.uid())
  )
);

-- 7.5 SHARED STICKERS POLICIES
DROP POLICY IF EXISTS "shared_stickers_all_policy" ON public.shared_stickers;
CREATE POLICY "shared_stickers_all_policy"
ON public.shared_stickers FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM public.couples
    WHERE couples.id = shared_stickers.couple_id
      AND (couples.user_one = auth.uid() OR couples.user_two = auth.uid())
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.couples
    WHERE couples.id = shared_stickers.couple_id
      AND (couples.user_one = auth.uid() OR couples.user_two = auth.uid())
  )
);

-- 7.6 NOTIFICATIONS POLICIES
DROP POLICY IF EXISTS "notifications_select_policy" ON public.notifications;
CREATE POLICY "notifications_select_policy"
ON public.notifications FOR SELECT
USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "notifications_update_policy" ON public.notifications;
CREATE POLICY "notifications_update_policy"
ON public.notifications FOR UPDATE
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "notifications_delete_policy" ON public.notifications;
CREATE POLICY "notifications_delete_policy"
ON public.notifications FOR DELETE
USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "notifications_insert_policy" ON public.notifications;
CREATE POLICY "notifications_insert_policy"
ON public.notifications FOR INSERT
WITH CHECK (auth.uid() IS NOT NULL);

-- ------------------------------------------------------------------------------
-- 8. REALTIME SUBSCRIPTION PUBLICATIONS
-- ------------------------------------------------------------------------------

-- Publicar en Supabase Realtime para sincronización instantánea
DO $$
BEGIN
  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.notes;
  EXCEPTION WHEN duplicate_object THEN END;

  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.comments;
  EXCEPTION WHEN duplicate_object THEN END;

  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.note_reactions;
  EXCEPTION WHEN duplicate_object THEN END;

  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;
  EXCEPTION WHEN duplicate_object THEN END;

  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.profiles;
  EXCEPTION WHEN duplicate_object THEN END;

  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.couple_milestones;
  EXCEPTION WHEN duplicate_object THEN END;
END $$;
