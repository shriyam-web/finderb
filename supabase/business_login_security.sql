-- Optional email OTP on business sign-in. Off until the owner turns it on.
-- Run once in the Supabase SQL editor.

ALTER TABLE "Business"
  ADD COLUMN IF NOT EXISTS "twoFactorEnabled" boolean NOT NULL DEFAULT false;
