-- KYB hardening: one-way PAN fingerprint for duplicate detection (never store full PAN).
-- Safe to re-run.

ALTER TABLE "Business" ADD COLUMN IF NOT EXISTS "panHash" TEXT;
ALTER TABLE "Business" ADD COLUMN IF NOT EXISTS "gstCity" TEXT;
ALTER TABLE "Business" ADD COLUMN IF NOT EXISTS "gstState" TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS "Business_panHash_verified_uidx"
  ON "Business" ("panHash")
  WHERE "panHash" IS NOT NULL AND lower(coalesce("kycStatus", '')) IN ('verified', 'approved');

CREATE UNIQUE INDEX IF NOT EXISTS "Business_gstin_verified_uidx"
  ON "Business" ("gstin")
  WHERE "gstin" IS NOT NULL AND lower(coalesce("kycStatus", '')) IN ('verified', 'approved');

CREATE UNIQUE INDEX IF NOT EXISTS "Business_cinNumber_verified_uidx"
  ON "Business" ("cinNumber")
  WHERE "cinNumber" IS NOT NULL AND lower(coalesce("kycStatus", '')) IN ('verified', 'approved');

CREATE UNIQUE INDEX IF NOT EXISTS "Business_udyamNumber_verified_uidx"
  ON "Business" ("udyamNumber")
  WHERE "udyamNumber" IS NOT NULL AND lower(coalesce("kycStatus", '')) IN ('verified', 'approved');

COMMENT ON COLUMN "Business"."panHash" IS
  'SHA-256 fingerprint of full PAN for duplicate checks. Full PAN is never stored.';
