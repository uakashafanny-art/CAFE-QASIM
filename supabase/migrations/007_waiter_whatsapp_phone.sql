-- Add an optional, dedicated WhatsApp destination for waiter receipts.
-- Additive and backward-compatible: existing rows remain NULL and the app
-- continues using its current phone_1 fallback until an owner sets a number.

ALTER TABLE public.settings
  ADD COLUMN IF NOT EXISTS waiter_whatsapp_phone text;

NOTIFY pgrst, 'reload schema';
