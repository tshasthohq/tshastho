-- CreateTable
CREATE TABLE "BloodReport" (
    "id" TEXT NOT NULL,
    "reporterId" TEXT NOT NULL,
    "targetType" TEXT NOT NULL,
    "targetId" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "note" TEXT,
    "status" TEXT NOT NULL DEFAULT 'OPEN',
    "resolvedById" TEXT,
    "resolvedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BloodReport_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "BloodReport_status_createdAt_idx" ON "BloodReport"("status", "createdAt");

-- CreateIndex
CREATE INDEX "BloodReport_targetType_targetId_idx" ON "BloodReport"("targetType", "targetId");

-- CreateIndex
CREATE UNIQUE INDEX "BloodReport_reporterId_targetType_targetId_key" ON "BloodReport"("reporterId", "targetType", "targetId");
