-- CreateTable
CREATE TABLE "DiagnosticShiftSwap" (
    "id" TEXT NOT NULL,
    "diagnosticId" TEXT NOT NULL,
    "branchId" TEXT,
    "type" TEXT NOT NULL DEFAULT 'SWAP',
    "date" VARCHAR(10) NOT NULL,
    "requesterId" TEXT NOT NULL,
    "targetId" TEXT NOT NULL,
    "reason" TEXT,
    "status" TEXT NOT NULL DEFAULT 'PENDING_TARGET',
    "targetNote" TEXT,
    "decidedBy" TEXT,
    "decidedAt" TIMESTAMP(3),
    "decisionNote" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DiagnosticShiftSwap_pkey" PRIMARY KEY ("id")
);


-- CreateIndex
CREATE INDEX "DiagnosticShiftSwap_diagnosticId_status_idx" ON "DiagnosticShiftSwap"("diagnosticId", "status");


-- CreateIndex
CREATE INDEX "DiagnosticShiftSwap_requesterId_idx" ON "DiagnosticShiftSwap"("requesterId");


-- CreateIndex
CREATE INDEX "DiagnosticShiftSwap_targetId_idx" ON "DiagnosticShiftSwap"("targetId");

