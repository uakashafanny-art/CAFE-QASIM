-- Cafe Qasim Migration 001: Category & All-Banner Columns + Storage Bucket (category-media)
-- Run in Supabase SQL Editor if these columns or storage bucket do not exist yet.

-- 1) Categories banner columns
ALTER TABLE public.categories
  ADD COLUMN IF NOT EXISTS banner_type text NOT NULL DEFAULT 'default',
  ADD COLUMN IF NOT EXISTS banner_video_url text,
  ADD COLUMN IF NOT EXISTS banner_poster_url text,
  ADD COLUMN IF NOT EXISTS banner_image_url text,
  ADD COLUMN IF NOT EXISTS banner_caption text;

-- Update legacy 'scene' values (if any) to 'default' and enforce allowed values
UPDATE public.categories
  SET banner_type = 'default'
  WHERE banner_type IS NULL OR banner_type = 'scene';

ALTER TABLE public.categories
  DROP CONSTRAINT IF EXISTS categories_banner_type_check;

ALTER TABLE public.categories
  ADD CONSTRAINT categories_banner_type_check
  CHECK (banner_type IN ('default', 'video', 'image', 'none'));

-- 2) Settings "Sab" (all_banner_*) columns
ALTER TABLE public.settings
  ADD COLUMN IF NOT EXISTS all_banner_type text NOT NULL DEFAULT 'default',
  ADD COLUMN IF NOT EXISTS all_banner_video_url text,
  ADD COLUMN IF NOT EXISTS all_banner_poster_url text,
  ADD COLUMN IF NOT EXISTS all_banner_image_url text,
  ADD COLUMN IF NOT EXISTS all_banner_caption text;

UPDATE public.settings
  SET all_banner_type = 'default'
  WHERE all_banner_type IS NULL OR all_banner_type = 'scene';

ALTER TABLE public.settings
  DROP CONSTRAINT IF EXISTS settings_all_banner_type_check;

ALTER TABLE public.settings
  ADD CONSTRAINT settings_all_banner_type_check
  CHECK (all_banner_type IN ('default', 'video', 'image', 'none'));

-- 3) Supabase Storage Bucket: category-media (public read, owner-only write, 25 MB limit)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'category-media',
  'category-media',
  true,
  26214400,
  ARRAY['video/mp4', 'video/webm', 'image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE
  SET public = true,
      file_size_limit = 26214400,
      allowed_mime_types = ARRAY['video/mp4', 'video/webm', 'image/jpeg', 'image/png', 'image/webp'];

-- Storage RLS Policies for category-media
DROP POLICY IF EXISTS "Public read category-media" ON storage.objects;
CREATE POLICY "Public read category-media"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'category-media');

DROP POLICY IF EXISTS "Owner manage category-media" ON storage.objects;
CREATE POLICY "Owner manage category-media"
  ON storage.objects FOR ALL
  USING (
    bucket_id = 'category-media'
    AND EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid() AND p.role = 'owner' AND p.is_active = true
    )
  )
  WITH CHECK (
    bucket_id = 'category-media'
    AND EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid() AND p.role = 'owner' AND p.is_active = true
    )
  );

-- 4) Reload PostgREST schema cache so new banner columns are immediately visible
NOTIFY pgrst, 'reload schema';

