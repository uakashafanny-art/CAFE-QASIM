-- Persist category banner media in Supabase so every visitor sees the same content.
alter table public.categories
  add column if not exists banner_type text not null default 'default'
    check (banner_type in ('default', 'video', 'image', 'none')),
  add column if not exists banner_video_url text,
  add column if not exists banner_poster_url text,
  add column if not exists banner_image_url text,
  add column if not exists banner_caption text;

comment on column public.categories.banner_video_url is 'Public Supabase Storage URL for this category video';
comment on column public.categories.banner_poster_url is 'Public poster image URL for this category video';
comment on column public.categories.banner_image_url is 'Public image URL for this category banner';
