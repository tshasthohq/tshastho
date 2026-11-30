-- CreateTable
CREATE TABLE "DiagnosticStaffLetter" (
    "id" TEXT NOT NULL,
    "diagnosticId" TEXT NOT NULL,
    "staffId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "refNo" TEXT NOT NULL,
    "lang" TEXT NOT NULL DEFAULT 'EN',
    "issuedDate" VARCHAR(10) NOT NULL,
    "issuedBy" TEXT,
    "voidedAt" TIMESTAMP(3),
    "voidedBy" TEXT,
    "voidReason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DiagnosticStaffLetter_pkey" PRIMARY KEY ("id")
);


-- CreateTable
CREATE TABLE "DiagnosticBiometricMap" (
    "id" TEXT NOT NULL,
    "diagnosticId" TEXT NOT NULL,
    "staffId" TEXT NOT NULL,
    "deviceUserId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DiagnosticBiometricMap_pkey" PRIMARY KEY ("id")
);


-- CreateTable
CREATE TABLE "DiagnosticSecurityEvent" (
    "id" TEXT NOT NULL,
    "diagnosticId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "ip" TEXT,
    "userAgent" TEXT,
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DiagnosticSecurityEvent_pkey" PRIMARY KEY ("id")
);


-- CreateTable
CREATE TABLE "DiagnosticHrPin" (
    "id" TEXT NOT NULL,
    "diagnosticId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "pinHash" TEXT NOT NULL,
    "failCount" INTEGER NOT NULL DEFAULT 0,
    "lockedUntil" TIMESTAMP(3),
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DiagnosticHrPin_pkey" PRIMARY KEY ("id")
);


-- CreateTable
CREATE TABLE "DiagnosticSessionRevoke" (
    "id" TEXT NOT NULL,
    "diagnosticId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "revokedBefore" TIMESTAMP(3) NOT NULL,
    "createdBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DiagnosticSessionRevoke_pkey" PRIMARY KEY ("id")
);


-- CreateIndex
CREATE INDEX "DiagnosticStaffLetter_diagnosticId_staffId_idx" ON "DiagnosticStaffLetter"("diagnosticId", "staffId");


-- CreateIndex
CREATE INDEX "DiagnosticBiometricMap_diagnosticId_staffId_idx" ON "DiagnosticBiometricMap"("diagnosticId", "staffId");


-- CreateIndex
CREATE UNIQUE INDEX "DiagnosticBiometricMap_diagnosticId_deviceUserId_key" ON "DiagnosticBiometricMap"("diagnosticId", "deviceUserId");


-- CreateIndex
CREATE INDEX "DiagnosticSecurityEvent_diagnosticId_userId_createdAt_idx" ON "DiagnosticSecurityEvent"("diagnosticId", "userId", "createdAt");


-- CreateIndex
CREATE UNIQUE INDEX "DiagnosticHrPin_diagnosticId_userId_key" ON "DiagnosticHrPin"("diagnosticId", "userId");


-- CreateIndex
CREATE UNIQUE INDEX "DiagnosticSessionRevoke_userId_key" ON "DiagnosticSessionRevoke"("userId");


-- CreateIndex
CREATE INDEX "DiagnosticSessionRevoke_diagnosticId_idx" ON "DiagnosticSessionRevoke"("diagnosticId");

