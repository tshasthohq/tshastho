-- CreateEnum
CREATE TYPE "HospitalReferralStatus" AS ENUM ('SENT', 'REPORT_RECEIVED', 'CANCELLED');

-- CreateTable
CREATE TABLE "HospitalLabReferral" (
    "id" TEXT NOT NULL,
    "hospitalId" TEXT NOT NULL,
    "branchId" TEXT NOT NULL,
    "labOrderId" TEXT NOT NULL,
    "diagnosticId" TEXT NOT NULL,
    "centerName" TEXT NOT NULL,
    "bookingId" TEXT,
    "bookingNo" TEXT,
    "status" "HospitalReferralStatus" NOT NULL DEFAULT 'SENT',
    "testNames" TEXT[],
    "note" TEXT,
    "reportUrl" TEXT,
    "resultNote" TEXT,
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "HospitalLabReferral_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "HospitalLabReferral_hospitalId_branchId_status_idx" ON "HospitalLabReferral"("hospitalId", "branchId", "status");

-- CreateIndex
CREATE INDEX "HospitalLabReferral_labOrderId_idx" ON "HospitalLabReferral"("labOrderId");

-- CreateIndex
CREATE INDEX "HospitalLabReferral_diagnosticId_idx" ON "HospitalLabReferral"("diagnosticId");

-- AddForeignKey
ALTER TABLE "HospitalLabReferral" ADD CONSTRAINT "HospitalLabReferral_hospitalId_fkey" FOREIGN KEY ("hospitalId") REFERENCES "Hospital"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HospitalLabReferral" ADD CONSTRAINT "HospitalLabReferral_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "HospitalBranch"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HospitalLabReferral" ADD CONSTRAINT "HospitalLabReferral_labOrderId_fkey" FOREIGN KEY ("labOrderId") REFERENCES "HospitalLabOrder"("id") ON DELETE CASCADE ON UPDATE CASCADE;

