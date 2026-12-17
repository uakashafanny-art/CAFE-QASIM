alter table public.settings
  add column if not exists hero_video_url text,
  add column if not exists hero_image_url text,
  add column if not exists hero_badge_1 text,
  add column if not exists hero_badge_2 text,
  add column if not exists hero_badge_3 text;

comment on column public.settings.hero_video_url is 'Optional homepage hero MP4/WebM URL';
comment on column public.settings.hero_image_url is 'Optional homepage hero image or video poster URL';
comment on column public.settings.hero_badge_1 is 'Homepage promotional highlight 1';
comment on column public.settings.hero_badge_2 is 'Homepage promotional highlight 2';
comment on column public.settings.hero_badge_3 is 'Homepage promotional highlight 3';
