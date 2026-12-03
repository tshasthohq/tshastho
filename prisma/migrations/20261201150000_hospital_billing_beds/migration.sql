-- CreateEnum
CREATE TYPE "HospitalInvoiceStatus" AS ENUM ('OPEN', 'PARTIAL', 'PAID', 'VOID');

-- CreateEnum
CREATE TYPE "HospitalPaymentMethod" AS ENUM ('CASH', 'BKASH', 'NAGAD', 'CARD', 'BANK', 'OTHER');

-- CreateEnum
CREATE TYPE "HospitalBedStatus" AS ENUM ('AVAILABLE', 'OCCUPIED', 'CLEANING', 'MAINTENANCE');

-- CreateEnum
CREATE TYPE "HospitalAdmissionStatus" AS ENUM ('ADMITTED', 'DISCHARGED');

-- CreateTable
CREATE TABLE "HospitalInvoice" (
    "id" TEXT NOT NULL,
    "hospitalId" TEXT NOT NULL,
    "branchId" TEXT NOT NULL,
    "seq" INTEGER NOT NULL,
    "invoiceNo" TEXT NOT NULL,
    "hospitalAppointmentId" TEXT,
    "admissionId" TEXT,
    "patientUserId" TEXT,
    "patientName" TEXT NOT NULL,
    "patientPhone" TEXT,
    "subtotal" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "discount" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "total" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "paidAmount" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "status" "HospitalInvoiceStatus" NOT NULL DEFAULT 'OPEN',
    "notes" TEXT,
    "voidReason" TEXT,
    "voidedAt" TIMESTAMP(3),
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "HospitalInvoice_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "HospitalInvoiceItem" (
    "id" TEXT NOT NULL,
    "invoiceId" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "qty" INTEGER NOT NULL DEFAULT 1,
    "unitPrice" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "amount" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "serviceId" TEXT,

    CONSTRAINT "HospitalInvoiceItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "HospitalPayment" (
    "id" TEXT NOT NULL,
    "invoiceId" TEXT NOT NULL,
    "hospitalId" TEXT NOT NULL,
    "branchId" TEXT NOT NULL,
    "amount" DECIMAL(12,2) NOT NULL,
    "method" "HospitalPaymentMethod" NOT NULL DEFAULT 'CASH',
    "reference" TEXT,
    "receivedById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "HospitalPayment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "HospitalWard" (
    "id" TEXT NOT NULL,
    "hospitalId" TEXT NOT NULL,
    "branchId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "type" TEXT NOT NULL DEFAULT 'GENERAL',
    "floor" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "HospitalWard_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "HospitalBed" (
    "id" TEXT NOT NULL,
    "hospitalId" TEXT NOT NULL,
    "branchId" TEXT NOT NULL,
    "wardId" TEXT NOT NULL,
    "bedNo" TEXT NOT NULL,
    "dailyRate" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "status" "HospitalBedStatus" NOT NULL DEFAULT 'AVAILABLE',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "HospitalBed_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "HospitalAdmission" (
    "id" TEXT NOT NULL,
    "hospitalId" TEXT NOT NULL,
    "branchId" TEXT NOT NULL,
    "bedId" TEXT NOT NULL,
    "patientUserId" TEXT,
    "patientName" TEXT NOT NULL,
    "patientPhone" TEXT,
    "age" INTEGER,
    "gender" TEXT,
    "doctorId" TEXT,
    "diagnosis" TEXT,
    "status" "HospitalAdmissionStatus" NOT NULL DEFAULT 'ADMITTED',
    "admittedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "dischargedAt" TIMESTAMP(3),
    "dischargeNote" TEXT,
    "invoiceId" TEXT,
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "HospitalAdmission_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "HospitalInvoice_hospitalId_branchId_createdAt_idx" ON "HospitalInvoice"("hospitalId", "branchId", "createdAt");

-- CreateIndex
CREATE INDEX "HospitalInvoice_hospitalId_status_idx" ON "HospitalInvoice"("hospitalId", "status");

-- CreateIndex
CREATE INDEX "HospitalInvoice_hospitalAppointmentId_idx" ON "HospitalInvoice"("hospitalAppointmentId");

-- CreateIndex
CREATE INDEX "HospitalInvoice_patientUserId_idx" ON "HospitalInvoice"("patientUserId");

-- CreateIndex
CREATE UNIQUE INDEX "HospitalInvoice_branchId_seq_key" ON "HospitalInvoice"("branchId", "seq");

-- CreateIndex
CREATE INDEX "HospitalInvoiceItem_invoiceId_idx" ON "HospitalInvoiceItem"("invoiceId");

-- CreateIndex
CREATE INDEX "HospitalPayment_invoiceId_idx" ON "HospitalPayment"("invoiceId");

-- CreateIndex
CREATE INDEX "HospitalPayment_hospitalId_branchId_createdAt_idx" ON "HospitalPayment"("hospitalId", "branchId", "createdAt");

-- CreateIndex
CREATE INDEX "HospitalWard_hospitalId_branchId_idx" ON "HospitalWard"("hospitalId", "branchId");

-- CreateIndex
CREATE UNIQUE INDEX "HospitalWard_branchId_name_key" ON "HospitalWard"("branchId", "name");

-- CreateIndex
CREATE INDEX "HospitalBed_hospitalId_branchId_status_idx" ON "HospitalBed"("hospitalId", "branchId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "HospitalBed_wardId_bedNo_key" ON "HospitalBed"("wardId", "bedNo");

-- CreateIndex
CREATE INDEX "HospitalAdmission_hospitalId_branchId_status_idx" ON "HospitalAdmission"("hospitalId", "branchId", "status");

-- CreateIndex
CREATE INDEX "HospitalAdmission_bedId_status_idx" ON "HospitalAdmission"("bedId", "status");

-- CreateIndex
CREATE INDEX "HospitalAdmission_patientUserId_idx" ON "HospitalAdmission"("patientUserId");

-- AddForeignKey
ALTER TABLE "HospitalInvoice" ADD CONSTRAINT "HospitalInvoice_hospitalId_fkey" FOREIGN KEY ("hospitalId") REFERENCES "Hospital"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HospitalInvoice" ADD CONSTRAINT "HospitalInvoice_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "HospitalBranch"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HospitalInvoiceItem" ADD CONSTRAINT "HospitalInvoiceItem_invoiceId_fkey" FOREIGN KEY ("invoiceId") REFERENCES "HospitalInvoice"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HospitalPayment" ADD CONSTRAINT "HospitalPayment_invoiceId_fkey" FOREIGN KEY ("invoiceId") REFERENCES "HospitalInvoice"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HospitalWard" ADD CONSTRAINT "HospitalWard_hospitalId_fkey" FOREIGN KEY ("hospitalId") REFERENCES "Hospital"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HospitalWard" ADD CONSTRAINT "HospitalWard_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "HospitalBranch"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HospitalBed" ADD CONSTRAINT "HospitalBed_hospitalId_fkey" FOREIGN KEY ("hospitalId") REFERENCES "Hospital"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HospitalBed" ADD CONSTRAINT "HospitalBed_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "HospitalBranch"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HospitalBed" ADD CONSTRAINT "HospitalBed_wardId_fkey" FOREIGN KEY ("wardId") REFERENCES "HospitalWard"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HospitalAdmission" ADD CONSTRAINT "HospitalAdmission_hospitalId_fkey" FOREIGN KEY ("hospitalId") REFERENCES "Hospital"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HospitalAdmission" ADD CONSTRAINT "HospitalAdmission_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "HospitalBranch"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HospitalAdmission" ADD CONSTRAINT "HospitalAdmission_bedId_fkey" FOREIGN KEY ("bedId") REFERENCES "HospitalBed"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

