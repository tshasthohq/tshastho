ALTER TABLE "BloodDonor" ADD COLUMN IF NOT EXISTS "referredById" TEXT;
CREATE INDEX IF NOT EXISTS "BloodDonor_referredById_idx" ON "BloodDonor"("referredById");
