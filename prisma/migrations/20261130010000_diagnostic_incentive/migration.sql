-- CreateTable
CREATE TABLE "DiagnosticIncentiveRule" (
    "id" TEXT NOT NULL,
    "diagnosticId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "scopeRole" TEXT,
    "scopeStaffId" TEXT,
    "metric" TEXT NOT NULL,
    "mode" TEXT NOT NULL,
    "amount" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "threshold" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "slabs" JSONB,
    "minScore" INTEGER,
    "capAmount" DECIMAL(12,2),
    "effectiveFrom" VARCHAR(10) NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DiagnosticIncentiveRule_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "DiagnosticIncentiveRule_diagnosticId_isActive_idx" ON "DiagnosticIncentiveRule"("diagnosticId", "isActive");

