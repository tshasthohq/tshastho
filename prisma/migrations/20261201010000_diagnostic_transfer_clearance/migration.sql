-- CreateTable
CREATE TABLE "DiagnosticStaffTransfer" (
    "id" TEXT NOT NULL,
    "diagnosticId" TEXT NOT NULL,
    "staffId" TEXT NOT NULL,
    "fromBranchId" TEXT,
    "toBranchId" TEXT,
    "fromRole" TEXT,
    "toRole" TEXT,
    "fromDesignation" TEXT,
    "toDesignation" TEXT,
    "effectiveDate" VARCHAR(10) NOT NULL,
    "reason" TEXT,
    "createdBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DiagnosticStaffTransfer_pkey" PRIMARY KEY ("id")
);


-- CreateTable
CREATE TABLE "DiagnosticStaffClearance" (
    "id" TEXT NOT NULL,
    "diagnosticId" TEXT NOT NULL,
    "staffId" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'OPEN',
    "lastWorkingDate" VARCHAR(10),
    "items" JSONB NOT NULL,
    "settlementNote" TEXT,
    "completedAt" TIMESTAMP(3),
    "createdBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DiagnosticStaffClearance_pkey" PRIMARY KEY ("id")
);


-- CreateIndex
CREATE INDEX "DiagnosticStaffTransfer_diagnosticId_staffId_idx" ON "DiagnosticStaffTransfer"("diagnosticId", "staffId");


-- CreateIndex
CREATE UNIQUE INDEX "DiagnosticStaffClearance_diagnosticId_staffId_key" ON "DiagnosticStaffClearance"("diagnosticId", "staffId");

