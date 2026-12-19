-- Cafe Qasim — Customer Loyalty Points Reward Program (Additive, Non-Destructive)
-- Safe to run multiple times (IF NOT EXISTS guards everywhere).

-- 1. Optional loyalty configuration columns on settings (id = 1)
ALTER TABLE public.settings
  ADD COLUMN IF NOT EXISTS loyalty_enabled boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS loyalty_earn_per_rs integer NOT NULL DEFAULT 100,
  ADD COLUMN IF NOT EXISTS loyalty_point_value_rs integer NOT NULL DEFAULT 5,
  ADD COLUMN IF NOT EXISTS loyalty_min_redeem_points integer NOT NULL DEFAULT 20,
  ADD COLUMN IF NOT EXISTS loyalty_max_discount_pct integer NOT NULL DEFAULT 50;

-- 2. Loyalty accounts keyed by normalized PK mobile number (03xxxxxxxxx)
CREATE TABLE IF NOT EXISTS public.loyalty_accounts (
  phone text PRIMARY KEY,
  customer_name text,
  points_balance integer NOT NULL DEFAULT 0 CHECK (points_balance >= 0),
  lifetime_earned integer NOT NULL DEFAULT 0 CHECK (lifetime_earned >= 0),
  lifetime_redeemed integer NOT NULL DEFAULT 0 CHECK (lifetime_redeemed >= 0),
  orders_count integer NOT NULL DEFAULT 0 CHECK (orders_count >= 0),
  total_spent integer NOT NULL DEFAULT 0 CHECK (total_spent >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 3. Immutable loyalty points audit ledger
CREATE TABLE IF NOT EXISTS public.loyalty_transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  phone text NOT NULL REFERENCES public.loyalty_accounts(phone) ON DELETE CASCADE,
  order_id uuid NULL,
  order_no integer NULL,
  tx_type text NOT NULL CHECK (tx_type IN ('earn', 'redeem', 'adjust', 'void_reversal')),
  points integer NOT NULL,
  amount_rs integer NOT NULL DEFAULT 0,
  note text,
  created_by uuid NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_loyalty_tx_phone_created
  ON public.loyalty_transactions (phone, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_loyalty_tx_order_type
  ON public.loyalty_transactions (order_id, tx_type);

-- 4. Enable Row Level Security (no public table dump allowed!)
ALTER TABLE public.loyalty_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.loyalty_transactions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Owner full access loyalty_accounts" ON public.loyalty_accounts;
CREATE POLICY "Owner full access loyalty_accounts"
  ON public.loyalty_accounts
  FOR ALL
  TO authenticated
  USING (public.is_owner())
  WITH CHECK (public.is_owner());

DROP POLICY IF EXISTS "Owner full access loyalty_transactions" ON public.loyalty_transactions;
CREATE POLICY "Owner full access loyalty_transactions"
  ON public.loyalty_transactions
  FOR ALL
  TO authenticated
  USING (public.is_owner())
  WITH CHECK (public.is_owner());

-- 5. Safe customer lookup RPC (returns ONLY the requested phone's own record & last 15 entries)
CREATE OR REPLACE FUNCTION public.lookup_loyalty_by_phone(p_phone text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_phone text := regexp_replace(coalesce(p_phone, ''), '[^0-9]', '', 'g');
  v_account jsonb;
  v_tx jsonb;
BEGIN
  IF v_phone LIKE '923%' AND length(v_phone) = 12 THEN
    v_phone := '0' || substring(v_phone from 3);
  END IF;

  IF v_phone !~ '^03[0-9]{9}$' THEN
    RETURN jsonb_build_object('account', NULL, 'transactions', '[]'::jsonb);
  END IF;

  SELECT to_jsonb(a) INTO v_account
  FROM public.loyalty_accounts a
  WHERE a.phone = v_phone;

  SELECT coalesce(jsonb_agg(to_jsonb(t)), '[]'::jsonb) INTO v_tx
  FROM (
    SELECT id, phone, order_id, order_no, tx_type, points, amount_rs, note, created_at
    FROM public.loyalty_transactions
    WHERE phone = v_phone
    ORDER BY created_at DESC
    LIMIT 15
  ) t;

  RETURN jsonb_build_object(
    'account', v_account,
    'transactions', v_tx
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.lookup_loyalty_by_phone(text) TO anon, authenticated;

-- Notify PostgREST to reload schema cache
NOTIFY pgrst, 'reload schema';
