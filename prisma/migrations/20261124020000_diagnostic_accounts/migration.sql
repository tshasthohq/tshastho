-- CreateTable
CREATE TABLE "DiagnosticCashClosing" (
    "id" TEXT NOT NULL,
    "diagnosticId" TEXT NOT NULL,
    "date" TEXT NOT NULL,
    "expected" DECIMAL(14,2) NOT NULL,
    "actual" DECIMAL(14,2) NOT NULL,
    "difference" DECIMAL(14,2) NOT NULL,
    "note" TEXT,
    "closedBy" TEXT,
    "closedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedBy" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DiagnosticCashClosing_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DiagnosticExpense" (
    "id" TEXT NOT NULL,
    "diagnosticId" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "category" TEXT NOT NULL,
    "amount" DECIMAL(14,2) NOT NULL,
    "method" TEXT NOT NULL DEFAULT 'CASH',
    "note" TEXT,
    "createdBy" TEXT,
    "voidedAt" TIMESTAMP(3),
    "voidedBy" TEXT,
    "voidReason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DiagnosticExpense_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "DiagnosticCashClosing_diagnosticId_date_key" ON "DiagnosticCashClosing"("diagnosticId", "date");

-- CreateIndex
CREATE INDEX "DiagnosticExpense_diagnosticId_date_idx" ON "DiagnosticExpense"("diagnosticId", "date");

