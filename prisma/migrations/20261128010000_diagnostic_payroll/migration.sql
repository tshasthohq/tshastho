-- CreateTable
CREATE TABLE "DiagnosticPayrollRun" (
    "id" TEXT NOT NULL,
    "diagnosticId" TEXT NOT NULL,
    "month" VARCHAR(7) NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'DRAFT',
    "totalGross" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "totalDeduct" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "totalNet" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "note" TEXT,
    "createdBy" TEXT,
    "approvedBy" TEXT,
    "approvedAt" TIMESTAMP(3),
    "lockedBy" TEXT,
    "lockedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DiagnosticPayrollRun_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DiagnosticPayrollLine" (
    "id" TEXT NOT NULL,
    "runId" TEXT NOT NULL,
    "diagnosticId" TEXT NOT NULL,
    "staffId" TEXT NOT NULL,
    "branchId" TEXT,
    "salaryType" TEXT NOT NULL,
    "workingDays" INTEGER NOT NULL DEFAULT 0,
    "presentDays" DECIMAL(5,1) NOT NULL DEFAULT 0,
    "paidLeaveDays" DECIMAL(5,1) NOT NULL DEFAULT 0,
    "unpaidLeaveDays" DECIMAL(5,1) NOT NULL DEFAULT 0,
    "absentDays" DECIMAL(5,1) NOT NULL DEFAULT 0,
    "lateCount" INTEGER NOT NULL DEFAULT 0,
    "overtimeMin" INTEGER NOT NULL DEFAULT 0,
    "grossEarned" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "overtimePay" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "bonus" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "incentive" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "absentDeduct" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "lateDeduct" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "advanceDeduct" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "otherDeduct" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "netPay" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "paidAmount" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "adjustNote" TEXT,
    "snapshot" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DiagnosticPayrollLine_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DiagnosticPayrollPayment" (
    "id" TEXT NOT NULL,
    "diagnosticId" TEXT NOT NULL,
    "lineId" TEXT NOT NULL,
    "staffId" TEXT NOT NULL,
    "amount" DECIMAL(12,2) NOT NULL,
    "method" TEXT NOT NULL DEFAULT 'CASH',
    "ref" TEXT,
    "note" TEXT,
    "expenseId" TEXT,
    "paidAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdBy" TEXT,
    "voidedAt" TIMESTAMP(3),
    "voidedBy" TEXT,
    "voidReason" TEXT,

    CONSTRAINT "DiagnosticPayrollPayment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DiagnosticStaffAdvance" (
    "id" TEXT NOT NULL,
    "diagnosticId" TEXT NOT NULL,
    "staffId" TEXT NOT NULL,
    "kind" TEXT NOT NULL DEFAULT 'ADVANCE',
    "amount" DECIMAL(12,2) NOT NULL,
    "installment" DECIMAL(12,2) NOT NULL,
    "recovered" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "date" VARCHAR(10) NOT NULL,
    "method" TEXT NOT NULL DEFAULT 'CASH',
    "reason" TEXT,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "expenseId" TEXT,
    "createdBy" TEXT,
    "cancelledBy" TEXT,
    "cancelReason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DiagnosticStaffAdvance_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DiagnosticAdvanceRecovery" (
    "id" TEXT NOT NULL,
    "diagnosticId" TEXT NOT NULL,
    "advanceId" TEXT NOT NULL,
    "lineId" TEXT NOT NULL,
    "month" VARCHAR(7) NOT NULL,
    "amount" DECIMAL(12,2) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DiagnosticAdvanceRecovery_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DiagnosticStaffAdjustment" (
    "id" TEXT NOT NULL,
    "diagnosticId" TEXT NOT NULL,
    "staffId" TEXT NOT NULL,
    "month" VARCHAR(7) NOT NULL,
    "type" TEXT NOT NULL,
    "amount" DECIMAL(12,2) NOT NULL,
    "note" TEXT,
    "createdBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "voidedAt" TIMESTAMP(3),
    "voidedBy" TEXT,

    CONSTRAINT "DiagnosticStaffAdjustment_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "DiagnosticPayrollRun_diagnosticId_month_key" ON "DiagnosticPayrollRun"("diagnosticId", "month");

-- CreateIndex
CREATE INDEX "DiagnosticPayrollLine_diagnosticId_staffId_idx" ON "DiagnosticPayrollLine"("diagnosticId", "staffId");

-- CreateIndex
CREATE UNIQUE INDEX "DiagnosticPayrollLine_runId_staffId_key" ON "DiagnosticPayrollLine"("runId", "staffId");

-- CreateIndex
CREATE INDEX "DiagnosticPayrollPayment_diagnosticId_lineId_idx" ON "DiagnosticPayrollPayment"("diagnosticId", "lineId");

-- CreateIndex
CREATE INDEX "DiagnosticStaffAdvance_diagnosticId_staffId_status_idx" ON "DiagnosticStaffAdvance"("diagnosticId", "staffId", "status");

-- CreateIndex
CREATE INDEX "DiagnosticAdvanceRecovery_diagnosticId_advanceId_idx" ON "DiagnosticAdvanceRecovery"("diagnosticId", "advanceId");

-- CreateIndex
CREATE INDEX "DiagnosticStaffAdjustment_diagnosticId_month_staffId_idx" ON "DiagnosticStaffAdjustment"("diagnosticId", "month", "staffId");

