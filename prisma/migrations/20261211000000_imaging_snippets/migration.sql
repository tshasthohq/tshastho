-- CreateTable
CREATE TABLE "DiagnosticSnippet" (
    "id" TEXT NOT NULL,
    "diagnosticId" TEXT NOT NULL,
    "scope" TEXT NOT NULL DEFAULT 'GLOBAL',
    "ownerId" TEXT,
    "modality" TEXT NOT NULL DEFAULT 'ANY',
    "code" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "category" TEXT,
    "useCount" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdBy" TEXT,
    "updatedBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DiagnosticSnippet_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DiagnosticReportTemplate" (
    "id" TEXT NOT NULL,
    "diagnosticId" TEXT NOT NULL,
    "modality" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "testIds" TEXT[],
    "sections" JSONB NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdBy" TEXT,
    "updatedBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DiagnosticReportTemplate_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "DiagnosticSnippet_diagnosticId_isActive_idx" ON "DiagnosticSnippet"("diagnosticId", "isActive");

-- CreateIndex
CREATE INDEX "DiagnosticSnippet_diagnosticId_code_idx" ON "DiagnosticSnippet"("diagnosticId", "code");

-- CreateIndex
CREATE INDEX "DiagnosticReportTemplate_diagnosticId_modality_idx" ON "DiagnosticReportTemplate"("diagnosticId", "modality");

-- CreateIndex
CREATE INDEX "DiagnosticReportTemplate_diagnosticId_isActive_idx" ON "DiagnosticReportTemplate"("diagnosticId", "isActive");
