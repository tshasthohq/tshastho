-- CreateTable
CREATE TABLE "DiagnosticNotice" (
    "id" TEXT NOT NULL,
    "diagnosticId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "important" BOOLEAN NOT NULL DEFAULT false,
    "pinned" BOOLEAN NOT NULL DEFAULT false,
    "branchId" TEXT,
    "role" TEXT,
    "expiresOn" VARCHAR(10),
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DiagnosticNotice_pkey" PRIMARY KEY ("id")
);


-- CreateTable
CREATE TABLE "DiagnosticNoticeRead" (
    "id" TEXT NOT NULL,
    "diagnosticId" TEXT NOT NULL,
    "noticeId" TEXT NOT NULL,
    "staffId" TEXT NOT NULL,
    "readAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DiagnosticNoticeRead_pkey" PRIMARY KEY ("id")
);


-- CreateIndex
CREATE INDEX "DiagnosticNotice_diagnosticId_isActive_idx" ON "DiagnosticNotice"("diagnosticId", "isActive");


-- CreateIndex
CREATE INDEX "DiagnosticNoticeRead_diagnosticId_staffId_idx" ON "DiagnosticNoticeRead"("diagnosticId", "staffId");


-- CreateIndex
CREATE UNIQUE INDEX "DiagnosticNoticeRead_noticeId_staffId_key" ON "DiagnosticNoticeRead"("noticeId", "staffId");

