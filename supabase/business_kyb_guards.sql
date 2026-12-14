-- Extra fields for KYC hold reasons and GST place checks.
-- Safe to re-run.

ALTER TABLE "Business" ADD COLUMN IF NOT EXISTS "gstCity" TEXT;
ALTER TABLE "Business" ADD COLUMN IF NOT EXISTS "gstState" TEXT;
ALTER TABLE "Business" ADD COLUMN IF NOT EXISTS "kycHoldReason" TEXT;

COMMENT ON COLUMN "Business"."kycHoldReason" IS
  'brand_name | duplicate_id | gst_city_mismatch — why auto-tick was held for review.';
