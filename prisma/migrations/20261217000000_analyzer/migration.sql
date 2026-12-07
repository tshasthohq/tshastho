CREATE TABLE "DiagnosticAnalyzer" (
    "id" TEXT NOT NULL,
    "diagnosticId" TEXT NOT NULL,
    "branchId" TEXT,
    "name" TEXT NOT NULL,
    "company" TEXT NOT NULL,
    "model" TEXT NOT NULL,
    "category" TEXT NOT NULL DEFAULT 'OTHER',
    "protocol" TEXT NOT NULL DEFAULT 'ASTM',
    "connection" TEXT NOT NULL DEFAULT 'BRIDGE',
    "keyHash" TEXT NOT NULL,
    "keyHint" TEXT,
    "lastSeenAt" TIMESTAMP(3),
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "notes" TEXT,
    "createdBy" TEXT,
    "updatedBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DiagnosticAnalyzer_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "DiagnosticAnalyzerMap" (
    "id" TEXT NOT NULL,
    "diagnosticId" TEXT NOT NULL,
    "analyzerId" TEXT NOT NULL,
    "instrumentCode" TEXT NOT NULL,
    "testCode" TEXT,
    "rowName" TEXT NOT NULL,
    "factor" DECIMAL(14,6) NOT NULL DEFAULT 1,
    "isActive" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "DiagnosticAnalyzerMap_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "DiagnosticAnalyzerMessage" (
    "id" TEXT NOT NULL,
    "diagnosticId" TEXT NOT NULL,
    "analyzerId" TEXT NOT NULL,
    "rawHash" TEXT NOT NULL,
    "sampleId" TEXT,
    "raw" TEXT NOT NULL,
    "results" JSONB,
    "status" TEXT NOT NULL DEFAULT 'RECEIVED',
    "error" TEXT,
    "orderId" TEXT,
    "receivedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "appliedAt" TIMESTAMP(3),
    "appliedBy" TEXT,

    CONSTRAINT "DiagnosticAnalyzerMessage_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "DiagnosticAnalyzer_keyHash_key" ON "DiagnosticAnalyzer"("keyHash");

CREATE INDEX "DiagnosticAnalyzer_diagnosticId_isActive_idx" ON "DiagnosticAnalyzer"("diagnosticId", "isActive");

CREATE UNIQUE INDEX "DiagnosticAnalyzerMap_analyzerId_instrumentCode_key" ON "DiagnosticAnalyzerMap"("analyzerId", "instrumentCode");

CREATE INDEX "DiagnosticAnalyzerMessage_diagnosticId_status_receivedAt_idx" ON "DiagnosticAnalyzerMessage"("diagnosticId", "status", "receivedAt");

CREATE INDEX "DiagnosticAnalyzerMessage_sampleId_idx" ON "DiagnosticAnalyzerMessage"("sampleId");

CREATE UNIQUE INDEX "DiagnosticAnalyzerMessage_analyzerId_rawHash_key" ON "DiagnosticAnalyzerMessage"("analyzerId", "rawHash");

ALTER TABLE "DiagnosticAnalyzerMap" ADD CONSTRAINT "DiagnosticAnalyzerMap_analyzerId_fkey" FOREIGN KEY ("analyzerId") REFERENCES "DiagnosticAnalyzer"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "DiagnosticAnalyzerMessage" ADD CONSTRAINT "DiagnosticAnalyzerMessage_analyzerId_fkey" FOREIGN KEY ("analyzerId") REFERENCES "DiagnosticAnalyzer"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
