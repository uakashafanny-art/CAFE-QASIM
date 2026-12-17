-- Cafe Qasim Migration 003: Single-Owner Profiles RLS, Role Constraint & SECURITY DEFINER Helpers
-- SAFE: Does NOT delete any rows from public.profiles or auth.users.
-- Review and confirm with "ok" before executing in Supabase SQL Editor.

-- 1) Non-recursive SECURITY DEFINER helper functions (owner-only in v1)
CREATE OR REPLACE FUNCTION public.is_owner()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid()
      AND is_active = true
      AND role = 'owner'
  );
$$;

-- Kept for existing RLS/RPC compatibility; equivalent to is_owner()
CREATE OR REPLACE FUNCTION public.is_staff()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.is_owner();
$$;

REVOKE ALL ON FUNCTION public.is_owner() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_owner() TO authenticated;

REVOKE ALL ON FUNCTION public.is_staff() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_staff() TO authenticated;

-- 2) Safely enforce role IN ('owner') ONLY if no non-owner rows exist (zero row deletion)
DO $$
DECLARE
  non_owner_count integer;
  c_name text;
BEGIN
  SELECT count(*) INTO non_owner_count
  FROM public.profiles
  WHERE role IS DISTINCT FROM 'owner';

  IF non_owner_count = 0 THEN
    FOR c_name IN
      SELECT conname
      FROM pg_constraint
      WHERE conrelid = 'public.profiles'::regclass
        AND contype = 'c'
        AND pg_get_constraintdef(oid) ILIKE '%role%'
    LOOP
      EXECUTE format('ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS %I', c_name);
    END LOOP;

    ALTER TABLE public.profiles
      ADD CONSTRAINT profiles_role_check CHECK (role IN ('owner'));
  ELSE
    RAISE NOTICE 'Skipped profiles_role_check update: % non-owner row(s) exist; no rows deleted.', non_owner_count;
  END IF;
END $$;

-- 3) Non-recursive RLS on public.profiles
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

DO $$
DECLARE
  pol RECORD;
BEGIN
  FOR pol IN
    SELECT policyname
    FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'profiles'
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.profiles', pol.policyname);
  END LOOP;
END $$;

-- Authenticated user can select ONLY their own row directly (auth.uid() = id, zero recursion)
CREATE POLICY "profiles_select_own"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

-- Only active owner can update profiles, and cannot demote/deactivate themselves
CREATE POLICY "profiles_update_owner"
  ON public.profiles
  FOR UPDATE
  TO authenticated
  USING (public.is_owner())
  WITH CHECK (
    public.is_owner()
    AND (
      id <> auth.uid()
      OR (role = 'owner' AND is_active = true)
    )
  );

-- 4) Reload PostgREST schema cache
NOTIFY pgrst, 'reload schema';

-- Optional safe owner profile repair (replace with your actual owner email ONLY if missing or inactive):
-- INSERT INTO public.profiles (id, full_name, role, is_active)
-- SELECT u.id, COALESCE(u.raw_user_meta_data->>'full_name', 'Cafe Owner'), 'owner', true
-- FROM auth.users u
-- WHERE u.email = 'YOUR_OWNER_EMAIL@example.com'
-- ON CONFLICT (id) DO UPDATE
--   SET role = 'owner',
--       is_active = true;
