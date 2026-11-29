-- AlterTable
ALTER TABLE "BloodDonor" ADD COLUMN "suspended" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "suspendedReason" TEXT;
