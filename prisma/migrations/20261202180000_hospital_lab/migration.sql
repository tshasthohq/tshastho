-- CreateEnum
CREATE TYPE "HospitalLabOrderStatus" AS ENUM ('ORDERED', 'SAMPLE_COLLECTED', 'COMPLETED', 'CANCELLED');

-- CreateTable
CREATE TABLE "HospitalLabTest" (
    "id" TEXT NOT NULL,
    "hospitalId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "category" TEXT,
    "sampleType" TEXT,
    "unit" TEXT,
    "referenceRange" TEXT,
    "price" DECIMAL(12,2) NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "HospitalLabTest_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "HospitalLabOrder" (
    "id" TEXT NOT NULL,
    "hospitalId" TEXT NOT NULL,
    "branchId" TEXT NOT NULL,
    "seq" INTEGER NOT NULL,
    "orderNo" TEXT NOT NULL,
    "hospitalAppointmentId" TEXT,
    "admissionId" TEXT,
    "patientUserId" TEXT,
    "patientName" TEXT NOT NULL,
    "patientPhone" TEXT,
    "orderedById" TEXT NOT NULL,
    "doctorName" TEXT,
    "status" "HospitalLabOrderStatus" NOT NULL DEFAULT 'ORDERED',
    "notes" TEXT,
    "invoiceId" TEXT,
    "sampleCollectedAt" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "HospitalLabOrder_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "HospitalLabOrderItem" (
    "id" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "testId" TEXT NOT NULL,
    "testName" TEXT NOT NULL,
    "price" DECIMAL(12,2) NOT NULL,
    "unit" TEXT,
    "referenceRange" TEXT,
    "resultValue" TEXT,
    "isAbnormal" BOOLEAN NOT NULL DEFAULT false,
    "remarks" TEXT,
    "resultAt" TIMESTAMP(3),
    "enteredById" TEXT,

    CONSTRAINT "HospitalLabOrderItem_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "HospitalLabTest_hospitalId_isActive_idx" ON "HospitalLabTest"("hospitalId", "isActive");

-- CreateIndex
CREATE UNIQUE INDEX "HospitalLabTest_hospitalId_name_key" ON "HospitalLabTest"("hospitalId", "name");

-- CreateIndex
CREATE INDEX "HospitalLabOrder_hospitalId_branchId_status_idx" ON "HospitalLabOrder"("hospitalId", "branchId", "status");

-- CreateIndex
CREATE INDEX "HospitalLabOrder_patientUserId_idx" ON "HospitalLabOrder"("patientUserId");

-- CreateIndex
CREATE UNIQUE INDEX "HospitalLabOrder_branchId_seq_key" ON "HospitalLabOrder"("branchId", "seq");

-- CreateIndex
CREATE INDEX "HospitalLabOrderItem_orderId_idx" ON "HospitalLabOrderItem"("orderId");

-- CreateIndex
CREATE INDEX "HospitalLabOrderItem_testId_idx" ON "HospitalLabOrderItem"("testId");

-- AddForeignKey
ALTER TABLE "HospitalLabTest" ADD CONSTRAINT "HospitalLabTest_hospitalId_fkey" FOREIGN KEY ("hospitalId") REFERENCES "Hospital"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HospitalLabOrder" ADD CONSTRAINT "HospitalLabOrder_hospitalId_fkey" FOREIGN KEY ("hospitalId") REFERENCES "Hospital"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HospitalLabOrder" ADD CONSTRAINT "HospitalLabOrder_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "HospitalBranch"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HospitalLabOrderItem" ADD CONSTRAINT "HospitalLabOrderItem_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "HospitalLabOrder"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HospitalLabOrderItem" ADD CONSTRAINT "HospitalLabOrderItem_testId_fkey" FOREIGN KEY ("testId") REFERENCES "HospitalLabTest"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

