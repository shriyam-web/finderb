-- Business entity type collected at registration for KYC routing.
-- Safe to re-run.

ALTER TABLE "Business" ADD COLUMN IF NOT EXISTS "entityType" TEXT;

COMMENT ON COLUMN "Business"."entityType" IS
  'proprietorship | partnership | llp | company | other — collected at registration for KYC.';
