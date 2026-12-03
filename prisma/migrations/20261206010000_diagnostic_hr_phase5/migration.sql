-- CreateTable
CREATE TABLE "DiagnosticAsset" (
    "id" TEXT NOT NULL,
    "diagnosticId" TEXT NOT NULL,
    "branchId" TEXT,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "category" TEXT NOT NULL DEFAULT 'OTHER',
    "serial" TEXT,
    "note" TEXT,
    "status" TEXT NOT NULL DEFAULT 'AVAILABLE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DiagnosticAsset_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DiagnosticAssetAssignment" (
    "id" TEXT NOT NULL,
    "diagnosticId" TEXT NOT NULL,
    "assetId" TEXT NOT NULL,
    "staffId" TEXT NOT NULL,
    "assignedAt" TEXT NOT NULL,
    "assignedBy" TEXT NOT NULL,
    "conditionOut" TEXT,
    "returnedAt" TEXT,
    "returnedTo" TEXT,
    "conditionIn" TEXT,
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DiagnosticAssetAssignment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DiagnosticChecklistTemplate" (
    "id" TEXT NOT NULL,
    "diagnosticId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "kind" TEXT NOT NULL DEFAULT 'OTHER',
    "dueDays" INTEGER NOT NULL DEFAULT 7,
    "sort" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DiagnosticChecklistTemplate_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DiagnosticOnboardingItem" (
    "id" TEXT NOT NULL,
    "diagnosticId" TEXT NOT NULL,
    "staffId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "kind" TEXT NOT NULL DEFAULT 'OTHER',
    "dueDate" TEXT,
    "done" BOOLEAN NOT NULL DEFAULT false,
    "doneAt" TIMESTAMP(3),
    "doneBy" TEXT,
    "note" TEXT,
    "createdBy" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DiagnosticOnboardingItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DiagnosticAppraisalCycle" (
    "id" TEXT NOT NULL,
    "diagnosticId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "startDate" TEXT NOT NULL,
    "endDate" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'OPEN',
    "createdBy" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DiagnosticAppraisalCycle_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DiagnosticAppraisal" (
    "id" TEXT NOT NULL,
    "diagnosticId" TEXT NOT NULL,
    "cycleId" TEXT NOT NULL,
    "staffId" TEXT NOT NULL,
    "ratings" JSONB NOT NULL,
    "score" DECIMAL(65,30),
    "strengths" TEXT,
    "improvements" TEXT,
    "goals" TEXT,
    "recommendation" TEXT NOT NULL DEFAULT 'NONE',
    "incrementPct" DECIMAL(65,30),
    "reviewerId" TEXT,
    "status" TEXT NOT NULL DEFAULT 'DRAFT',
    "staffComment" TEXT,
    "submittedAt" TIMESTAMP(3),
    "acknowledgedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DiagnosticAppraisal_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DiagnosticTraining" (
    "id" TEXT NOT NULL,
    "diagnosticId" TEXT NOT NULL,
    "staffId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "provider" TEXT,
    "date" TEXT NOT NULL,
    "expiresOn" TEXT,
    "certificateUrl" TEXT,
    "note" TEXT,
    "createdBy" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DiagnosticTraining_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "DiagnosticAsset_diagnosticId_status_idx" ON "DiagnosticAsset"("diagnosticId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "DiagnosticAsset_diagnosticId_code_key" ON "DiagnosticAsset"("diagnosticId", "code");

-- CreateIndex
CREATE INDEX "DiagnosticAssetAssignment_diagnosticId_staffId_idx" ON "DiagnosticAssetAssignment"("diagnosticId", "staffId");

-- CreateIndex
CREATE INDEX "DiagnosticAssetAssignment_assetId_idx" ON "DiagnosticAssetAssignment"("assetId");

-- CreateIndex
CREATE INDEX "DiagnosticChecklistTemplate_diagnosticId_idx" ON "DiagnosticChecklistTemplate"("diagnosticId");

-- CreateIndex
CREATE INDEX "DiagnosticOnboardingItem_diagnosticId_staffId_idx" ON "DiagnosticOnboardingItem"("diagnosticId", "staffId");

-- CreateIndex
CREATE INDEX "DiagnosticAppraisalCycle_diagnosticId_status_idx" ON "DiagnosticAppraisalCycle"("diagnosticId", "status");

-- CreateIndex
CREATE INDEX "DiagnosticAppraisal_diagnosticId_staffId_idx" ON "DiagnosticAppraisal"("diagnosticId", "staffId");

-- CreateIndex
CREATE UNIQUE INDEX "DiagnosticAppraisal_cycleId_staffId_key" ON "DiagnosticAppraisal"("cycleId", "staffId");

-- CreateIndex
CREATE INDEX "DiagnosticTraining_diagnosticId_staffId_idx" ON "DiagnosticTraining"("diagnosticId", "staffId");

-- CreateIndex
CREATE INDEX "DiagnosticTraining_diagnosticId_expiresOn_idx" ON "DiagnosticTraining"("diagnosticId", "expiresOn");

-- AddForeignKey
ALTER TABLE "DiagnosticAsset" ADD CONSTRAINT "DiagnosticAsset_diagnosticId_fkey" FOREIGN KEY ("diagnosticId") REFERENCES "Diagnostic"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DiagnosticAssetAssignment" ADD CONSTRAINT "DiagnosticAssetAssignment_diagnosticId_fkey" FOREIGN KEY ("diagnosticId") REFERENCES "Diagnostic"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DiagnosticAssetAssignment" ADD CONSTRAINT "DiagnosticAssetAssignment_assetId_fkey" FOREIGN KEY ("assetId") REFERENCES "DiagnosticAsset"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DiagnosticChecklistTemplate" ADD CONSTRAINT "DiagnosticChecklistTemplate_diagnosticId_fkey" FOREIGN KEY ("diagnosticId") REFERENCES "Diagnostic"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DiagnosticOnboardingItem" ADD CONSTRAINT "DiagnosticOnboardingItem_diagnosticId_fkey" FOREIGN KEY ("diagnosticId") REFERENCES "Diagnostic"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DiagnosticAppraisalCycle" ADD CONSTRAINT "DiagnosticAppraisalCycle_diagnosticId_fkey" FOREIGN KEY ("diagnosticId") REFERENCES "Diagnostic"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DiagnosticAppraisal" ADD CONSTRAINT "DiagnosticAppraisal_diagnosticId_fkey" FOREIGN KEY ("diagnosticId") REFERENCES "Diagnostic"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DiagnosticAppraisal" ADD CONSTRAINT "DiagnosticAppraisal_cycleId_fkey" FOREIGN KEY ("cycleId") REFERENCES "DiagnosticAppraisalCycle"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DiagnosticTraining" ADD CONSTRAINT "DiagnosticTraining_diagnosticId_fkey" FOREIGN KEY ("diagnosticId") REFERENCES "Diagnostic"("id") ON DELETE CASCADE ON UPDATE CASCADE;

