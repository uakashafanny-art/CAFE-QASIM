alter table public.settings
  add column if not exists all_banner_type text not null default 'default',
  add column if not exists all_banner_video_url text,
  add column if not exists all_banner_poster_url text,
  add column if not exists all_banner_image_url text,
  add column if not exists all_banner_caption text;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.settings'::regclass
      and conname = 'settings_all_banner_type_check'
  ) then
    alter table public.settings
      add constraint settings_all_banner_type_check
      check (all_banner_type in ('default', 'video', 'image', 'none'));
  end if;
end
$$;

comment on column public.settings.all_banner_type is 'All-categories banner display mode: default, video, image, or none.';
comment on column public.settings.all_banner_video_url is 'Optional all-categories banner video URL.';
comment on column public.settings.all_banner_poster_url is 'Optional poster image URL for the all-categories banner video.';
comment on column public.settings.all_banner_image_url is 'Optional all-categories banner image URL.';
comment on column public.settings.all_banner_caption is 'Optional caption displayed over the all-categories banner.';

notify pgrst, 'reload schema';
