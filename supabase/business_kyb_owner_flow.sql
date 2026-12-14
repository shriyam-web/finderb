-- Owner DigiLocker KYC + company CIN fields for tiered business verification.
-- Safe to re-run. Does not store Aadhaar/PAN document files.

ALTER TABLE "Business" ADD COLUMN IF NOT EXISTS "ownerKycStatus" TEXT;
ALTER TABLE "Business" ADD COLUMN IF NOT EXISTS "ownerKycName" TEXT;
ALTER TABLE "Business" ADD COLUMN IF NOT EXISTS "ownerKycVerifiedAt" TIMESTAMPTZ;
ALTER TABLE "Business" ADD COLUMN IF NOT EXISTS "ownerKycReferenceId" TEXT;
ALTER TABLE "Business" ADD COLUMN IF NOT EXISTS "ownerKycVerificationId" TEXT;
ALTER TABLE "Business" ADD COLUMN IF NOT EXISTS "cinNumber" TEXT;

COMMENT ON COLUMN "Business"."ownerKycStatus" IS
  'pending | verified — DigiLocker owner person check (no document files stored).';
COMMENT ON COLUMN "Business"."ownerKycName" IS
  'Name returned from DigiLocker Aadhaar/PAN consent; used for director / PAN match.';
COMMENT ON COLUMN "Business"."cinNumber" IS
  'MCA CIN used for company director-match verification.';
