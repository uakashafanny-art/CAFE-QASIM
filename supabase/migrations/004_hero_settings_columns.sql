-- Cafe Qasim Migration 004: Hero Banner & Marquee Customization Columns
-- Additive only (no existing data deleted or overwritten).
-- Run in Supabase SQL Editor if you want Hero image, message, chips, and marquee edits synced across all devices.

ALTER TABLE public.settings
  ADD COLUMN IF NOT EXISTS hero_image_url text,
  ADD COLUMN IF NOT EXISTS hero_subtitle text,
  ADD COLUMN IF NOT EXISTS hero_chips text[],
  ADD COLUMN IF NOT EXISTS marquee_text text;

-- Reload PostgREST schema cache so new settings columns are immediately visible
NOTIFY pgrst, 'reload schema';
