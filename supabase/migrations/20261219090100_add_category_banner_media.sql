alter table public.categories
  add column if not exists banner_type text not null default 'default',
  add column if not exists banner_video_url text,
  add column if not exists banner_poster_url text,
  add column if not exists banner_image_url text,
  add column if not exists banner_caption text;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.categories'::regclass
      and conname = 'categories_banner_type_check'
  ) then
    alter table public.categories
      add constraint categories_banner_type_check
      check (banner_type in ('default', 'video', 'image', 'none'));
  end if;
end
$$;

comment on column public.categories.banner_type is 'Category banner display mode: default, video, image, or none.';
comment on column public.categories.banner_video_url is 'Optional category banner video URL.';
comment on column public.categories.banner_poster_url is 'Optional poster image URL for the category banner video.';
comment on column public.categories.banner_image_url is 'Optional category banner image URL.';
comment on column public.categories.banner_caption is 'Optional caption displayed over the category banner.';

notify pgrst, 'reload schema';
