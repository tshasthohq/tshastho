-- CreateTable
CREATE TABLE "HospitalActionOtp" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "hospitalId" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "targetId" TEXT NOT NULL,
    "codeHash" TEXT NOT NULL,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "usedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "HospitalActionOtp_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "HospitalActionOtp_userId_hospitalId_action_targetId_created_idx" ON "HospitalActionOtp"("userId", "hospitalId", "action", "targetId", "createdAt");

-- CreateIndex
CREATE INDEX "HospitalActionOtp_expiresAt_idx" ON "HospitalActionOtp"("expiresAt");

