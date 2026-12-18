alter table public.settings
  add column if not exists all_banner_type text not null default 'default'
    check (all_banner_type in ('default', 'video', 'image', 'none')),
  add column if not exists all_banner_video_url text,
  add column if not exists all_banner_poster_url text,
  add column if not exists all_banner_image_url text,
  add column if not exists all_banner_caption text;

comment on column public.settings.all_banner_video_url is 'Public Supabase Storage URL for the all-categories banner video';
comment on column public.settings.all_banner_poster_url is 'Public poster image URL for the all-categories banner video';
comment on column public.settings.all_banner_image_url is 'Public image URL for the all-categories banner';
comment on column public.settings.all_banner_caption is 'Optional caption for the all-categories banner';

notify pgrst, 'reload schema';
