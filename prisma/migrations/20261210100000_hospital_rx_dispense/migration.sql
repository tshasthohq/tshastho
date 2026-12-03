-- CreateTable
CREATE TABLE "HospitalRxDispense" (
    "id" TEXT NOT NULL,
    "hospitalId" TEXT NOT NULL,
    "branchId" TEXT NOT NULL,
    "prescriptionId" TEXT NOT NULL,
    "patientUserId" TEXT,
    "patientName" TEXT NOT NULL,
    "dispensedById" TEXT NOT NULL,
    "totalAmount" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "invoiceId" TEXT,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "HospitalRxDispense_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "HospitalRxDispenseItem" (
    "id" TEXT NOT NULL,
    "dispenseId" TEXT NOT NULL,
    "prescriptionItemId" TEXT,
    "medicineName" TEXT NOT NULL,
    "qty" INTEGER NOT NULL,
    "unitPrice" DECIMAL(12,2) NOT NULL,
    "amount" DECIMAL(12,2) NOT NULL,

    CONSTRAINT "HospitalRxDispenseItem_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "HospitalRxDispense_prescriptionId_key" ON "HospitalRxDispense"("prescriptionId");

-- CreateIndex
CREATE INDEX "HospitalRxDispense_hospitalId_branchId_createdAt_idx" ON "HospitalRxDispense"("hospitalId", "branchId", "createdAt");

-- CreateIndex
CREATE INDEX "HospitalRxDispenseItem_dispenseId_idx" ON "HospitalRxDispenseItem"("dispenseId");

-- AddForeignKey
ALTER TABLE "HospitalRxDispense" ADD CONSTRAINT "HospitalRxDispense_hospitalId_fkey" FOREIGN KEY ("hospitalId") REFERENCES "Hospital"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HospitalRxDispense" ADD CONSTRAINT "HospitalRxDispense_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "HospitalBranch"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HospitalRxDispenseItem" ADD CONSTRAINT "HospitalRxDispenseItem_dispenseId_fkey" FOREIGN KEY ("dispenseId") REFERENCES "HospitalRxDispense"("id") ON DELETE CASCADE ON UPDATE CASCADE;

