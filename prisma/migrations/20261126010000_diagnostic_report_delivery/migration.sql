-- CreateTable
CREATE TABLE "DiagnosticReportDelivery" (
    "id" TEXT NOT NULL,
    "diagnosticId" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "channel" TEXT NOT NULL,
    "sentTo" TEXT,
    "overrideDue" BOOLEAN NOT NULL DEFAULT false,
    "overrideReason" TEXT,
    "note" TEXT,
    "createdBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DiagnosticReportDelivery_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "DiagnosticReportDelivery_diagnosticId_orderId_idx" ON "DiagnosticReportDelivery"("diagnosticId", "orderId");

