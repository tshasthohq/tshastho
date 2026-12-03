-- CreateTable
CREATE TABLE "DiagnosticReportImage" (
    "id" TEXT NOT NULL,
    "diagnosticId" TEXT NOT NULL,
    "itemId" TEXT NOT NULL,
    "path" TEXT NOT NULL,
    "caption" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DiagnosticReportImage_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "DiagnosticReportImage_diagnosticId_itemId_idx" ON "DiagnosticReportImage"("diagnosticId", "itemId");
