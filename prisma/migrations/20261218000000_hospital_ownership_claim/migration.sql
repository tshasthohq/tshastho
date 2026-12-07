-- CreateEnum
CREATE TYPE "HospitalOwnershipClaimStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

-- CreateTable
CREATE TABLE "HospitalOwnershipClaim" (
    "id" TEXT NOT NULL,
    "hospitalId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "email" TEXT,
    "designation" TEXT NOT NULL,
    "message" TEXT,
    "proofUrl" TEXT,
    "status" "HospitalOwnershipClaimStatus" NOT NULL DEFAULT 'PENDING',
    "reviewedById" TEXT,
    "reviewNote" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "HospitalOwnershipClaim_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "HospitalOwnershipClaim_hospitalId_status_idx" ON "HospitalOwnershipClaim"("hospitalId", "status");

-- CreateIndex
CREATE INDEX "HospitalOwnershipClaim_userId_idx" ON "HospitalOwnershipClaim"("userId");

-- CreateIndex
CREATE INDEX "HospitalOwnershipClaim_status_createdAt_idx" ON "HospitalOwnershipClaim"("status", "createdAt");

-- AddForeignKey
ALTER TABLE "HospitalOwnershipClaim" ADD CONSTRAINT "HospitalOwnershipClaim_hospitalId_fkey" FOREIGN KEY ("hospitalId") REFERENCES "Hospital"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HospitalOwnershipClaim" ADD CONSTRAINT "HospitalOwnershipClaim_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

