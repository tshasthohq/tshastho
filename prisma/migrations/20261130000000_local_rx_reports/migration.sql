-- CreateTable
CREATE TABLE "LocalRxReport" (
    "id" TEXT NOT NULL,
    "doctorId" TEXT NOT NULL,
    "localPrescriptionId" TEXT NOT NULL,
    "testName" TEXT,
    "filePath" TEXT NOT NULL,
    "mimeType" TEXT,
    "sizeBytes" INTEGER,
    "note" TEXT,
    "uploadedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LocalRxReport_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "LocalRxReport_localPrescriptionId_idx" ON "LocalRxReport"("localPrescriptionId");

-- CreateIndex
CREATE INDEX "LocalRxReport_doctorId_createdAt_idx" ON "LocalRxReport"("doctorId", "createdAt");

-- AddForeignKey
ALTER TABLE "LocalRxReport" ADD CONSTRAINT "LocalRxReport_doctorId_fkey" FOREIGN KEY ("doctorId") REFERENCES "Doctor"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LocalRxReport" ADD CONSTRAINT "LocalRxReport_localPrescriptionId_fkey" FOREIGN KEY ("localPrescriptionId") REFERENCES "LocalPrescription"("id") ON DELETE CASCADE ON UPDATE CASCADE;

