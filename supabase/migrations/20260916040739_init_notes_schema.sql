-- ==============================================================================
-- MIGRATION: 20260916040739_init_notes_schema.sql
-- NOTELOVE - INITIAL DATABASE SCHEMA, RLS POLICIES, FUNCTIONS & STORAGE
-- ==============================================================================

-- 1. EXTENSIONS
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 2. HELPER FUNCTIONS
-- Función para generar códigos de pareja únicos de 6 caracteres alfanuméricos legibles
CREATE OR REPLACE FUNCTION public.generate_pairing_code() 
RETURNS TEXT AS $$
DECLARE
  characters TEXT := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; -- Excluye caracteres ambiguos (0, O, 1, I)
  result TEXT := '';
  i INTEGER := 0;
BEGIN
  FOR i IN 1..6 LOOP
    result := result || substr(characters, floor(random() * length(characters) + 1)::integer, 1);
  END LOOP;
  RETURN result;
END;
$$ LANGUAGE plpgsql VOLATILE;

-- Función para actualizar timestamps automáticamente
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = timezone('utc'::text, now());
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 3. TABLES DEFINITIONS

-- A) PROFILES (Extensión del usuario en auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT NOT NULL,
    display_name TEXT,
    avatar_url TEXT,
    partner_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    pairing_code VARCHAR(6) UNIQUE NOT NULL DEFAULT public.generate_pairing_code(),
    push_token TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- B) COUPLES (Vínculo de pareja bidireccional)
CREATE TABLE IF NOT EXISTS public.couples (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_one UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    user_two UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    CONSTRAINT unique_couple_pair UNIQUE (user_one, user_two),
    CONSTRAINT different_users CHECK (user_one <> user_two)
);

-- C) NOTES (Lienzos, fotos intervenidas y datos vectoriales)
CREATE TABLE IF NOT EXISTS public.notes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    couple_id UUID NOT NULL REFERENCES public.couples(id) ON DELETE CASCADE,
    sender_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    image_url TEXT NOT NULL,
    vector_data JSONB NOT NULL DEFAULT '{}'::jsonb,
    background_image_url TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- D) COMMENTS (Comentarios en tiempo real en cada nota)
CREATE TABLE IF NOT EXISTS public.comments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    note_id UUID NOT NULL REFERENCES public.notes(id) ON DELETE CASCADE,
    sender_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 4. PERFORMANCE INDEXES
CREATE INDEX IF NOT EXISTS idx_profiles_pairing_code ON public.profiles(pairing_code);
CREATE INDEX IF NOT EXISTS idx_profiles_partner_id ON public.profiles(partner_id);
CREATE INDEX IF NOT EXISTS idx_couples_users ON public.couples(user_one, user_two);
CREATE INDEX IF NOT EXISTS idx_notes_couple_id_created_at ON public.notes(couple_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_notes_sender_id ON public.notes(sender_id);
CREATE INDEX IF NOT EXISTS idx_comments_note_id_created_at ON public.comments(note_id, created_at ASC);

-- 5. TRIGGERS

-- Trigger para updated_at en profiles
DROP TRIGGER IF EXISTS set_profiles_updated_at ON public.profiles;
CREATE TRIGGER set_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE PROCEDURE public.handle_updated_at();

-- Trigger para auto-crear perfil cuando se registra un usuario en auth.users
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
  new_code TEXT;
  code_exists BOOLEAN;
BEGIN
  LOOP
    new_code := public.generate_pairing_code();
    SELECT EXISTS (SELECT 1 FROM public.profiles WHERE pairing_code = new_code) INTO code_exists;
    EXIT WHEN NOT code_exists;
  END LOOP;

  INSERT INTO public.profiles (id, email, display_name, avatar_url, pairing_code)
  VALUES (
    NEW.id,
    COALESCE(NEW.email, ''),
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name', split_part(COALESCE(NEW.email, ''), '@', 1)),
    NEW.raw_user_meta_data->>'avatar_url',
    new_code
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();

-- 6. RPC / DATABASE FUNCTIONS

-- A) Canjear código de pareja atómicamente
CREATE OR REPLACE FUNCTION public.redeem_pairing_code(code TEXT)
RETURNS JSONB AS $$
DECLARE
  current_user_id UUID := auth.uid();
  target_partner_id UUID;
  new_couple_id UUID;
  existing_couple_id UUID;
BEGIN
  IF current_user_id IS NULL THEN
    RAISE EXCEPTION 'Usuario no autenticado';
  END IF;

  -- 1. Buscar el perfil que tiene el código de emparejamiento
  SELECT id INTO target_partner_id
  FROM public.profiles
  WHERE UPPER(pairing_code) = UPPER(TRIM(code));

  IF target_partner_id IS NULL THEN
    RETURN jsonb_build_object('success', false, 'message', 'Código de pareja inválido o no encontrado');
  END IF;

  IF target_partner_id = current_user_id THEN
    RETURN jsonb_build_object('success', false, 'message', 'No puedes emparejarte con tu propio código');
  END IF;

  -- 2. Verificar si alguno de los dos usuarios ya tiene pareja activa
  SELECT id INTO existing_couple_id
  FROM public.couples
  WHERE user_one IN (current_user_id, target_partner_id)
     OR user_two IN (current_user_id, target_partner_id)
  LIMIT 1;

  IF existing_couple_id IS NOT NULL THEN
    RETURN jsonb_build_object('success', false, 'message', 'Uno de los usuarios ya está vinculado a una pareja');
  END IF;

  -- 3. Crear el registro de pareja ordenando los UUIDs consistentemente
  INSERT INTO public.couples (user_one, user_two)
  VALUES (
    LEAST(current_user_id, target_partner_id),
    GREATEST(current_user_id, target_partner_id)
  )
  RETURNING id INTO new_couple_id;

  -- 4. Actualizar mutuamente el partner_id en los perfiles
  UPDATE public.profiles SET partner_id = target_partner_id WHERE id = current_user_id;
  UPDATE public.profiles SET partner_id = current_user_id WHERE id = target_partner_id;

  RETURN jsonb_build_object(
    'success', true,
    'couple_id', new_couple_id,
    'partner_id', target_partner_id,
    'message', '¡Pareja emparejada con éxito!'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- B) Obtener el ID de la pareja del usuario autenticado
CREATE OR REPLACE FUNCTION public.get_my_couple_id()
RETURNS UUID AS $$
  SELECT id FROM public.couples
  WHERE user_one = auth.uid() OR user_two = auth.uid()
  LIMIT 1;
$$ LANGUAGE sql STABLE SECURITY DEFINER;

-- 7. ROW LEVEL SECURITY (RLS) POLICIES

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.couples ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.comments ENABLE ROW LEVEL SECURITY;

-- 7.1 PROFILES POLICIES
DROP POLICY IF EXISTS "profiles_select_policy" ON public.profiles;
CREATE POLICY "profiles_select_policy"
ON public.profiles FOR SELECT
USING (
  auth.uid() = id OR 
  auth.uid() = partner_id OR
  auth.uid() IN (
    SELECT user_one FROM public.couples WHERE user_two = profiles.id
    UNION
    SELECT user_two FROM public.couples WHERE user_one = profiles.id
  )
);

DROP POLICY IF EXISTS "profiles_update_policy" ON public.profiles;
CREATE POLICY "profiles_update_policy"
ON public.profiles FOR UPDATE
USING (auth.uid() = id)
WITH CHECK (auth.uid() = id);

-- 7.2 COUPLES POLICIES
DROP POLICY IF EXISTS "couples_select_policy" ON public.couples;
CREATE POLICY "couples_select_policy"
ON public.couples FOR SELECT
USING (auth.uid() = user_one OR auth.uid() = user_two);

-- 7.3 NOTES POLICIES
DROP POLICY IF EXISTS "notes_select_policy" ON public.notes;
CREATE POLICY "notes_select_policy"
ON public.notes FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.couples
    WHERE couples.id = notes.couple_id
      AND (couples.user_one = auth.uid() OR couples.user_two = auth.uid())
  )
);

DROP POLICY IF EXISTS "notes_insert_policy" ON public.notes;
CREATE POLICY "notes_insert_policy"
ON public.notes FOR INSERT
WITH CHECK (
  auth.uid() = sender_id AND
  EXISTS (
    SELECT 1 FROM public.couples
    WHERE couples.id = notes.couple_id
      AND (couples.user_one = auth.uid() OR couples.user_two = auth.uid())
  )
);

DROP POLICY IF EXISTS "notes_delete_policy" ON public.notes;
CREATE POLICY "notes_delete_policy"
ON public.notes FOR DELETE
USING (
  auth.uid() = sender_id OR
  EXISTS (
    SELECT 1 FROM public.couples
    WHERE couples.id = notes.couple_id
      AND (couples.user_one = auth.uid() OR couples.user_two = auth.uid())
  )
);

-- 7.4 COMMENTS POLICIES
DROP POLICY IF EXISTS "comments_select_policy" ON public.comments;
CREATE POLICY "comments_select_policy"
ON public.comments FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.notes
    JOIN public.couples ON couples.id = notes.couple_id
    WHERE notes.id = comments.note_id
      AND (couples.user_one = auth.uid() OR couples.user_two = auth.uid())
  )
);

DROP POLICY IF EXISTS "comments_insert_policy" ON public.comments;
CREATE POLICY "comments_insert_policy"
ON public.comments FOR INSERT
WITH CHECK (
  auth.uid() = sender_id AND
  EXISTS (
    SELECT 1 FROM public.notes
    JOIN public.couples ON couples.id = notes.couple_id
    WHERE notes.id = comments.note_id
      AND (couples.user_one = auth.uid() OR couples.user_two = auth.uid())
  )
);

DROP POLICY IF EXISTS "comments_delete_policy" ON public.comments;
CREATE POLICY "comments_delete_policy"
ON public.comments FOR DELETE
USING (
  auth.uid() = sender_id OR
  EXISTS (
    SELECT 1 FROM public.notes
    JOIN public.couples ON couples.id = notes.couple_id
    WHERE notes.id = comments.note_id
      AND (couples.user_one = auth.uid() OR couples.user_two = auth.uid())
  )
);

-- 8. SUPABASE STORAGE BUCKET & RLS POLICIES (Bucket: drawings)
INSERT INTO storage.buckets (id, name, public)
VALUES ('drawings', 'drawings', false)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "storage_drawings_select_policy" ON storage.objects;
CREATE POLICY "storage_drawings_select_policy"
ON storage.objects FOR SELECT
USING (
  bucket_id = 'drawings' AND
  EXISTS (
    SELECT 1 FROM public.couples
    WHERE couples.id::text = (storage.foldername(name))[1]
      AND (couples.user_one = auth.uid() OR couples.user_two = auth.uid())
  )
);

DROP POLICY IF EXISTS "storage_drawings_insert_policy" ON storage.objects;
CREATE POLICY "storage_drawings_insert_policy"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'drawings' AND
  EXISTS (
    SELECT 1 FROM public.couples
    WHERE couples.id::text = (storage.foldername(name))[1]
      AND (couples.user_one = auth.uid() OR couples.user_two = auth.uid())
  )
);

DROP POLICY IF EXISTS "storage_drawings_delete_policy" ON storage.objects;
CREATE POLICY "storage_drawings_delete_policy"
ON storage.objects FOR DELETE
USING (
  bucket_id = 'drawings' AND
  EXISTS (
    SELECT 1 FROM public.couples
    WHERE couples.id::text = (storage.foldername(name))[1]
      AND (couples.user_one = auth.uid() OR couples.user_two = auth.uid())
  )
);

-- 9. REALTIME PUBLICATION
DO $$
BEGIN
  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.notes;
  EXCEPTION
    WHEN duplicate_object THEN NULL;
  END;
  
  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.comments;
  EXCEPTION
    WHEN duplicate_object THEN NULL;
  END;
END $$;
