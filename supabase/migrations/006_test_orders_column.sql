-- Cafe Qasim — Test Orders Separation (Additive, Non-Destructive)
-- Marks test/practice orders separately from real cafe orders so reports stay clean.
-- Safe to run multiple times.

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS is_test boolean NOT NULL DEFAULT false;

CREATE INDEX IF NOT EXISTS idx_orders_is_test_created
  ON public.orders (is_test, created_at DESC);

NOTIFY pgrst, 'reload schema';
