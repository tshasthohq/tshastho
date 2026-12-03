-- CreateTable
CREATE TABLE "DiagnosticPaymentSetting" (
    "id" TEXT NOT NULL,
    "diagnosticId" TEXT NOT NULL,
    "mode" TEXT NOT NULL DEFAULT 'MANUAL',
    "bkashNo" TEXT,
    "bkashType" TEXT,
    "nagadNo" TEXT,
    "nagadType" TEXT,
    "instructions" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT false,
    "updatedBy" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DiagnosticPaymentSetting_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DiagnosticOnlinePayment" (
    "id" TEXT NOT NULL,
    "diagnosticId" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "amount" DECIMAL(12,2) NOT NULL,
    "trxId" TEXT NOT NULL,
    "senderNo" TEXT,
    "patientPhone" TEXT,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "rejectReason" TEXT,
    "verifiedAt" TIMESTAMP(3),
    "verifiedBy" TEXT,
    "orderPaymentId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DiagnosticOnlinePayment_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "DiagnosticPaymentSetting_diagnosticId_key" ON "DiagnosticPaymentSetting"("diagnosticId");

-- CreateIndex
CREATE INDEX "DiagnosticOnlinePayment_diagnosticId_status_idx" ON "DiagnosticOnlinePayment"("diagnosticId", "status");

-- CreateIndex
CREATE INDEX "DiagnosticOnlinePayment_orderId_idx" ON "DiagnosticOnlinePayment"("orderId");

-- CreateIndex
CREATE UNIQUE INDEX "DiagnosticOnlinePayment_diagnosticId_provider_trxId_key" ON "DiagnosticOnlinePayment"("diagnosticId", "provider", "trxId");

-- AddForeignKey
ALTER TABLE "DiagnosticPaymentSetting" ADD CONSTRAINT "DiagnosticPaymentSetting_diagnosticId_fkey" FOREIGN KEY ("diagnosticId") REFERENCES "Diagnostic"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DiagnosticOnlinePayment" ADD CONSTRAINT "DiagnosticOnlinePayment_diagnosticId_fkey" FOREIGN KEY ("diagnosticId") REFERENCES "Diagnostic"("id") ON DELETE CASCADE ON UPDATE CASCADE;

