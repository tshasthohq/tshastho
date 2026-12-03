-- CreateTable
CREATE TABLE "DiagnosticJobOpening" (
    "id" TEXT NOT NULL,
    "diagnosticId" TEXT NOT NULL,
    "branchId" TEXT,
    "title" TEXT NOT NULL,
    "department" TEXT,
    "vacancies" INTEGER NOT NULL DEFAULT 1,
    "description" TEXT,
    "requirements" TEXT,
    "salaryMin" DECIMAL(12,2),
    "salaryMax" DECIMAL(12,2),
    "status" TEXT NOT NULL DEFAULT 'OPEN',
    "closeDate" TEXT,
    "createdBy" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DiagnosticJobOpening_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DiagnosticCandidate" (
    "id" TEXT NOT NULL,
    "diagnosticId" TEXT NOT NULL,
    "openingId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "email" TEXT,
    "source" TEXT NOT NULL DEFAULT 'MANUAL',
    "experience" TEXT,
    "expectedSalary" DECIMAL(12,2),
    "cvUrl" TEXT,
    "note" TEXT,
    "stage" TEXT NOT NULL DEFAULT 'APPLIED',
    "rating" INTEGER,
    "rejectReason" TEXT,
    "offerSalary" DECIMAL(12,2),
    "offerDate" TEXT,
    "joinDate" TEXT,
    "hiredStaffId" TEXT,
    "createdBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DiagnosticCandidate_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DiagnosticInterview" (
    "id" TEXT NOT NULL,
    "diagnosticId" TEXT NOT NULL,
    "candidateId" TEXT NOT NULL,
    "round" INTEGER NOT NULL DEFAULT 1,
    "scheduledDate" TEXT NOT NULL,
    "scheduledTime" TEXT,
    "mode" TEXT NOT NULL DEFAULT 'ONSITE',
    "interviewer" TEXT,
    "status" TEXT NOT NULL DEFAULT 'SCHEDULED',
    "score" INTEGER,
    "feedback" TEXT,
    "result" TEXT,
    "createdBy" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DiagnosticInterview_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "DiagnosticJobOpening_diagnosticId_status_idx" ON "DiagnosticJobOpening"("diagnosticId", "status");

-- CreateIndex
CREATE INDEX "DiagnosticCandidate_diagnosticId_stage_idx" ON "DiagnosticCandidate"("diagnosticId", "stage");

-- CreateIndex
CREATE INDEX "DiagnosticCandidate_openingId_idx" ON "DiagnosticCandidate"("openingId");

-- CreateIndex
CREATE UNIQUE INDEX "DiagnosticCandidate_openingId_phone_key" ON "DiagnosticCandidate"("openingId", "phone");

-- CreateIndex
CREATE INDEX "DiagnosticInterview_candidateId_idx" ON "DiagnosticInterview"("candidateId");

-- CreateIndex
CREATE INDEX "DiagnosticInterview_diagnosticId_scheduledDate_idx" ON "DiagnosticInterview"("diagnosticId", "scheduledDate");

-- AddForeignKey
ALTER TABLE "DiagnosticJobOpening" ADD CONSTRAINT "DiagnosticJobOpening_diagnosticId_fkey" FOREIGN KEY ("diagnosticId") REFERENCES "Diagnostic"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DiagnosticCandidate" ADD CONSTRAINT "DiagnosticCandidate_diagnosticId_fkey" FOREIGN KEY ("diagnosticId") REFERENCES "Diagnostic"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DiagnosticCandidate" ADD CONSTRAINT "DiagnosticCandidate_openingId_fkey" FOREIGN KEY ("openingId") REFERENCES "DiagnosticJobOpening"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DiagnosticInterview" ADD CONSTRAINT "DiagnosticInterview_diagnosticId_fkey" FOREIGN KEY ("diagnosticId") REFERENCES "Diagnostic"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DiagnosticInterview" ADD CONSTRAINT "DiagnosticInterview_candidateId_fkey" FOREIGN KEY ("candidateId") REFERENCES "DiagnosticCandidate"("id") ON DELETE CASCADE ON UPDATE CASCADE;

