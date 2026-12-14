-- DigiLocker DOB + matched MCA director DIN for company identity binding.
-- Safe to re-run. Does not store Aadhaar numbers or photos.

ALTER TABLE "Business" ADD COLUMN IF NOT EXISTS "ownerKycDob" TEXT;
ALTER TABLE "Business" ADD COLUMN IF NOT EXISTS "kycDirectorDin" TEXT;

COMMENT ON COLUMN "Business"."ownerKycDob" IS
  'YYYY-MM-DD from DigiLocker Aadhaar/user_details — used with name to bind company directors.';
COMMENT ON COLUMN "Business"."kycDirectorDin" IS
  'MCA DIN matched during CIN verification (name + DOB).';
