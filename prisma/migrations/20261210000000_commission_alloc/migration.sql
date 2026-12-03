-- CreateTable
CREATE TABLE "DiagnosticCommissionAlloc" (
    "id" TEXT NOT NULL,
    "diagnosticId" TEXT NOT NULL,
    "referrerId" TEXT NOT NULL,
    "payoutId" TEXT NOT NULL,
    "commissionId" TEXT NOT NULL,
    "amount" DECIMAL(14,2) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DiagnosticCommissionAlloc_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "DiagnosticCommissionAlloc_diagnosticId_referrerId_idx" ON "DiagnosticCommissionAlloc"("diagnosticId", "referrerId");

-- CreateIndex
CREATE INDEX "DiagnosticCommissionAlloc_payoutId_idx" ON "DiagnosticCommissionAlloc"("payoutId");

-- CreateIndex
CREATE INDEX "DiagnosticCommissionAlloc_commissionId_idx" ON "DiagnosticCommissionAlloc"("commissionId");
