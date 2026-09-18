-- ==============================================================================
-- NOTELOVE - SUPABASE DATABASE SCHEMA, RLS & FUNCTIONS
-- ==============================================================================

-- 1. EXTENSIONS
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 2. ENUMS & HELPERS (Random 6-char pairing code generator)
CREATE OR REPLACE FUNCTION generate_pairing_code() 
RETURNS TEXT AS $$
DECLARE
  characters TEXT := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; -- Sin caracteres ambiguos (0, O, 1, I)
  result TEXT := '';
  i INTEGER := 0;
BEGIN
  FOR i IN 1..6 LOOP
    result := result || substr(characters, floor(random() * length(characters) + 1)::integer, 1);
  END LOOP;
  RETURN result;
END;
$$ LANGUAGE plpgsql VOLATILE;

-- 3. PROFILES TABLE
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT NOT NULL,
    partner_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    pairing_code VARCHAR(6) UNIQUE NOT NULL DEFAULT generate_pairing_code(),
    push_token TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 4. COUPLES TABLE
CREATE TABLE IF NOT EXISTS public.couples (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_one UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    user_two UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    CONSTRAINT unique_couple_pair UNIQUE (user_one, user_two),
    CONSTRAINT different_users CHECK (user_one <> user_two)
);

-- 5. NOTES TABLE
CREATE TABLE IF NOT EXISTS public.notes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    couple_id UUID NOT NULL REFERENCES public.couples(id) ON DELETE CASCADE,
    sender_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    image_url TEXT NOT NULL,
    vector_data JSONB NOT NULL DEFAULT '{}'::jsonb,
    background_image_url TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 6. COMMENTS TABLE
CREATE TABLE IF NOT EXISTS public.comments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    note_id UUID NOT NULL REFERENCES public.notes(id) ON DELETE CASCADE,
    sender_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- ==============================================================================
-- TRIGGERS & RPC FUNCTIONS
-- ==============================================================================

-- A) Trigger: Auto-crear perfil al registrarse un usuario en auth.users
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
  new_code TEXT;
  code_exists BOOLEAN;
BEGIN
  LOOP
    new_code := generate_pairing_code();
    SELECT EXISTS (SELECT 1 FROM public.profiles WHERE pairing_code = new_code) INTO code_exists;
    EXIT WHEN NOT code_exists;
  END LOOP;

  INSERT INTO public.profiles (id, email, pairing_code)
  VALUES (
    NEW.id,
    COALESCE(NEW.email, ''),
    new_code
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();

-- B) RPC: Vincular pareja mediante pairing_code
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

  -- 2. Verificar si alguno ya tiene pareja
  SELECT id INTO existing_couple_id
  FROM public.couples
  WHERE user_one IN (current_user_id, target_partner_id)
     OR user_two IN (current_user_id, target_partner_id)
  LIMIT 1;

  IF existing_couple_id IS NOT EXISTS THEN
    -- Crear registro de pareja
    INSERT INTO public.couples (user_one, user_two)
    VALUES (LEAST(current_user_id, target_partner_id), GREATEST(current_user_id, target_partner_id))
    RETURNING id INTO new_couple_id;

    -- Actualizar partner_id en perfiles
    UPDATE public.profiles SET partner_id = target_partner_id WHERE id = current_user_id;
    UPDATE public.profiles SET partner_id = current_user_id WHERE id = target_partner_id;

    RETURN jsonb_build_object(
      'success', true,
      'couple_id', new_couple_id,
      'partner_id', target_partner_id,
      'message', '¡Pareja emparejada con éxito!'
    );
  ELSE
    RETURN jsonb_build_object('success', false, 'message', 'Uno de los usuarios ya está vinculado a una pareja');
  END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ==============================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ==============================================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.couples ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.comments ENABLE ROW LEVEL SECURITY;

-- 1. PROFILES RLS
DROP POLICY IF EXISTS "Los usuarios pueden ver su propio perfil y el de su pareja" ON public.profiles;
CREATE POLICY "Los usuarios pueden ver su propio perfil y el de su pareja"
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

DROP POLICY IF EXISTS "Los usuarios pueden actualizar su propio perfil" ON public.profiles;
CREATE POLICY "Los usuarios pueden actualizar su propio perfil"
ON public.profiles FOR UPDATE
USING (auth.uid() = id)
WITH CHECK (auth.uid() = id);

-- 2. COUPLES RLS
DROP POLICY IF EXISTS "Los miembros pueden ver su pareja" ON public.couples;
CREATE POLICY "Los miembros pueden ver su pareja"
ON public.couples FOR SELECT
USING (auth.uid() = user_one OR auth.uid() = user_two);

-- 3. NOTES RLS (Acceso exclusivo para los miembros de la pareja)
DROP POLICY IF EXISTS "Los miembros de la pareja pueden ver sus notas" ON public.notes;
CREATE POLICY "Los miembros de la pareja pueden ver sus notas"
ON public.notes FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.couples
    WHERE couples.id = notes.couple_id
      AND (couples.user_one = auth.uid() OR couples.user_two = auth.uid())
  )
);

DROP POLICY IF EXISTS "Los miembros de la pareja pueden insertar notas" ON public.notes;
CREATE POLICY "Los miembros de la pareja pueden insertar notas"
ON public.notes FOR INSERT
WITH CHECK (
  auth.uid() = sender_id AND
  EXISTS (
    SELECT 1 FROM public.couples
    WHERE couples.id = notes.couple_id
      AND (couples.user_one = auth.uid() OR couples.user_two = auth.uid())
  )
);

DROP POLICY IF EXISTS "El remitente puede eliminar su nota" ON public.notes;
CREATE POLICY "El remitente puede eliminar su nota"
ON public.notes FOR DELETE
USING (
  auth.uid() = sender_id OR
  EXISTS (
    SELECT 1 FROM public.couples
    WHERE couples.id = notes.couple_id
      AND (couples.user_one = auth.uid() OR couples.user_two = auth.uid())
  )
);

-- 4. COMMENTS RLS
DROP POLICY IF EXISTS "Los miembros de la pareja pueden ver comentarios de sus notas" ON public.comments;
CREATE POLICY "Los miembros de la pareja pueden ver comentarios de sus notas"
ON public.comments FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.notes
    JOIN public.couples ON couples.id = notes.couple_id
    WHERE notes.id = comments.note_id
      AND (couples.user_one = auth.uid() OR couples.user_two = auth.uid())
  )
);

DROP POLICY IF EXISTS "Los miembros pueden comentar en sus notas" ON public.comments;
CREATE POLICY "Los miembros pueden comentar en sus notas"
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

-- ==============================================================================
-- SUPABASE STORAGE CONFIGURATION & RLS (Bucket: drawings)
-- ==============================================================================

-- Crear bucket de almacenamiento privado para los dibujos
INSERT INTO storage.buckets (id, name, public)
VALUES ('drawings', 'drawings', false)
ON CONFLICT (id) DO NOTHING;

-- Políticas de Storage para el bucket 'drawings'
-- Path esperado: drawings/<couple_id>/<filename>.png
DROP POLICY IF EXISTS "Los miembros de la pareja pueden ver sus dibujos" ON storage.objects;
CREATE POLICY "Los miembros de la pareja pueden ver sus dibujos"
ON storage.objects FOR SELECT
USING (
  bucket_id = 'drawings' AND
  EXISTS (
    SELECT 1 FROM public.couples
    WHERE couples.id::text = (storage.foldername(name))[1]
      AND (couples.user_one = auth.uid() OR couples.user_two = auth.uid())
  )
);

DROP POLICY IF EXISTS "Los miembros de la pareja pueden subir sus dibujos" ON storage.objects;
CREATE POLICY "Los miembros de la pareja pueden subir sus dibujos"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'drawings' AND
  EXISTS (
    SELECT 1 FROM public.couples
    WHERE couples.id::text = (storage.foldername(name))[1]
      AND (couples.user_one = auth.uid() OR couples.user_two = auth.uid())
  )
);

-- ==============================================================================
-- REALTIME REPLICATION ENABLEMENT
-- ==============================================================================
ALTER PUBLICATION supabase_realtime ADD TABLE public.notes;
ALTER PUBLICATION supabase_realtime ADD TABLE public.comments;
