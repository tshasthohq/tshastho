CREATE TABLE "DiagnosticQcControl" (
    "id" TEXT NOT NULL,
    "diagnosticId" TEXT NOT NULL,
    "testId" TEXT,
    "analyte" TEXT NOT NULL,
    "level" TEXT NOT NULL DEFAULT 'Normal',
    "lotNo" TEXT,
    "unit" TEXT,
    "mean" DECIMAL(14,4) NOT NULL,
    "sd" DECIMAL(14,4) NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdBy" TEXT,
    "updatedBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DiagnosticQcControl_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "DiagnosticQcResult" (
    "id" TEXT NOT NULL,
    "diagnosticId" TEXT NOT NULL,
    "controlId" TEXT NOT NULL,
    "runAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "value" DECIMAL(14,4) NOT NULL,
    "zScore" DECIMAL(8,3) NOT NULL,
    "flag" TEXT NOT NULL DEFAULT 'OK',
    "rule" TEXT,
    "note" TEXT,
    "enteredBy" TEXT,
    "voidedAt" TIMESTAMP(3),
    "voidReason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DiagnosticQcResult_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "DiagnosticQcControl_diagnosticId_isActive_idx" ON "DiagnosticQcControl"("diagnosticId", "isActive");

CREATE INDEX "DiagnosticQcResult_controlId_runAt_idx" ON "DiagnosticQcResult"("controlId", "runAt");

CREATE INDEX "DiagnosticQcResult_diagnosticId_runAt_idx" ON "DiagnosticQcResult"("diagnosticId", "runAt");

ALTER TABLE "DiagnosticQcResult" ADD CONSTRAINT "DiagnosticQcResult_controlId_fkey" FOREIGN KEY ("controlId") REFERENCES "DiagnosticQcControl"("id") ON DELETE CASCADE ON UPDATE CASCADE;
