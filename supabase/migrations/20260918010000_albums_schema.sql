-- ==============================================================================
-- MIGRATION: 20260918010000_albums_schema.sql
-- NOTELOVE - INTERACTIVE BOOK ALBUMS & PAGES
-- ==============================================================================

-- 1. TABLA: albums (Libros de Recuerdos)
CREATE TABLE IF NOT EXISTS public.albums (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    couple_id UUID NOT NULL REFERENCES public.couples(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    description TEXT,
    cover_image_url TEXT,
    category VARCHAR(30) NOT NULL DEFAULT 'special' CHECK (category IN ('trips', 'dates', 'anniversary', 'special', 'fun', 'custom')),
    theme_color TEXT NOT NULL DEFAULT '#FF2E63',
    icon TEXT NOT NULL DEFAULT '📖',
    created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- Índices para albums
CREATE INDEX IF NOT EXISTS idx_albums_couple_id ON public.albums(couple_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_albums_category ON public.albums(couple_id, category);

-- Trigger para updated_at en albums
DROP TRIGGER IF EXISTS set_albums_updated_at ON public.albums;
CREATE TRIGGER set_albums_updated_at
  BEFORE UPDATE ON public.albums
  FOR EACH ROW EXECUTE PROCEDURE public.handle_updated_at();

-- 2. TABLA: album_pages (Páginas y Fotos del Libro)
CREATE TABLE IF NOT EXISTS public.album_pages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    album_id UUID NOT NULL REFERENCES public.albums(id) ON DELETE CASCADE,
    image_url TEXT NOT NULL,
    title TEXT,
    caption TEXT,
    mini_drawing_svg TEXT,
    page_number INTEGER NOT NULL DEFAULT 1,
    location TEXT,
    date_taken DATE,
    created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- Índices para album_pages
CREATE INDEX IF NOT EXISTS idx_album_pages_album_id ON public.album_pages(album_id, page_number ASC, created_at ASC);

-- 3. ROW LEVEL SECURITY (RLS) POLICIES
ALTER TABLE public.albums ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.album_pages ENABLE ROW LEVEL SECURITY;

-- 3.1 ALBUMS POLICIES
DROP POLICY IF EXISTS "albums_all_policy" ON public.albums;
CREATE POLICY "albums_all_policy"
ON public.albums FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM public.couples
    WHERE couples.id = albums.couple_id
      AND (couples.user_one = auth.uid() OR couples.user_two = auth.uid())
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.couples
    WHERE couples.id = albums.couple_id
      AND (couples.user_one = auth.uid() OR couples.user_two = auth.uid())
  )
);

-- 3.2 ALBUM PAGES POLICIES
DROP POLICY IF EXISTS "album_pages_all_policy" ON public.album_pages;
CREATE POLICY "album_pages_all_policy"
ON public.album_pages FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM public.albums
    JOIN public.couples ON couples.id = albums.couple_id
    WHERE albums.id = album_pages.album_id
      AND (couples.user_one = auth.uid() OR couples.user_two = auth.uid())
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.albums
    JOIN public.couples ON couples.id = albums.couple_id
    WHERE albums.id = album_pages.album_id
      AND (couples.user_one = auth.uid() OR couples.user_two = auth.uid())
  )
);

-- 4. STORAGE BUCKET: album_photos
INSERT INTO storage.buckets (id, name, public)
VALUES ('album_photos', 'album_photos', true)
ON CONFLICT (id) DO NOTHING;

-- Políticas de Storage para album_photos
DROP POLICY IF EXISTS "album_photos_select_policy" ON storage.objects;
CREATE POLICY "album_photos_select_policy"
ON storage.objects FOR SELECT
USING (bucket_id = 'album_photos');

DROP POLICY IF EXISTS "album_photos_insert_policy" ON storage.objects;
CREATE POLICY "album_photos_insert_policy"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'album_photos' AND auth.role() = 'authenticated');

-- 5. REALTIME PUBLICATIONS
DO $$
BEGIN
  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.albums;
  EXCEPTION WHEN duplicate_object THEN END;

  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.album_pages;
  EXCEPTION WHEN duplicate_object THEN END;
END $$;
