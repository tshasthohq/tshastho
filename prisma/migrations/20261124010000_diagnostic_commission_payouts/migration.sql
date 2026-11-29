-- CreateTable
CREATE TABLE "DiagnosticCommissionPayout" (
    "id" TEXT NOT NULL,
    "diagnosticId" TEXT NOT NULL,
    "referrerId" TEXT NOT NULL,
    "amount" DECIMAL(14,2) NOT NULL,
    "method" TEXT NOT NULL DEFAULT 'CASH',
    "reference" TEXT,
    "note" TEXT,
    "paidAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdBy" TEXT,
    "voidedAt" TIMESTAMP(3),
    "voidedBy" TEXT,
    "voidReason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DiagnosticCommissionPayout_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "DiagnosticCommissionPayout_diagnosticId_referrerId_idx" ON "DiagnosticCommissionPayout"("diagnosticId", "referrerId");

-- CreateIndex
CREATE INDEX "DiagnosticCommissionPayout_referrerId_paidAt_idx" ON "DiagnosticCommissionPayout"("referrerId", "paidAt");

-- AddForeignKey
ALTER TABLE "DiagnosticCommissionPayout" ADD CONSTRAINT "DiagnosticCommissionPayout_referrerId_fkey" FOREIGN KEY ("referrerId") REFERENCES "DiagnosticReferrer"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

