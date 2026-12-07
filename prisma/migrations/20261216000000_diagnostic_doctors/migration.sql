CREATE TABLE "DiagnosticDoctor" (
    "id" TEXT NOT NULL,
    "diagnosticId" TEXT NOT NULL,
    "doctorId" TEXT NOT NULL,
    "chamberId" TEXT,
    "room" TEXT,
    "rentType" TEXT NOT NULL DEFAULT 'FREE',
    "rentAmount" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "rentFrom" TIMESTAMP(3),
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "notes" TEXT,
    "createdBy" TEXT,
    "updatedBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DiagnosticDoctor_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "DiagnosticDoctorRent" (
    "id" TEXT NOT NULL,
    "diagnosticId" TEXT NOT NULL,
    "linkId" TEXT NOT NULL,
    "periodKey" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "amount" DECIMAL(14,2) NOT NULL,
    "paid" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "status" TEXT NOT NULL DEFAULT 'DUE',
    "note" TEXT,
    "createdBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DiagnosticDoctorRent_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "DiagnosticDoctorRentPayment" (
    "id" TEXT NOT NULL,
    "diagnosticId" TEXT NOT NULL,
    "rentId" TEXT NOT NULL,
    "amount" DECIMAL(14,2) NOT NULL,
    "method" TEXT NOT NULL DEFAULT 'CASH',
    "reference" TEXT,
    "note" TEXT,
    "receivedBy" TEXT,
    "paidAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "voidedAt" TIMESTAMP(3),
    "voidReason" TEXT,

    CONSTRAINT "DiagnosticDoctorRentPayment_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "DiagnosticDoctor_diagnosticId_isActive_idx" ON "DiagnosticDoctor"("diagnosticId", "isActive");

CREATE UNIQUE INDEX "DiagnosticDoctor_diagnosticId_doctorId_key" ON "DiagnosticDoctor"("diagnosticId", "doctorId");

CREATE INDEX "DiagnosticDoctorRent_diagnosticId_status_idx" ON "DiagnosticDoctorRent"("diagnosticId", "status");

CREATE UNIQUE INDEX "DiagnosticDoctorRent_linkId_periodKey_kind_key" ON "DiagnosticDoctorRent"("linkId", "periodKey", "kind");

CREATE INDEX "DiagnosticDoctorRentPayment_rentId_idx" ON "DiagnosticDoctorRentPayment"("rentId");

CREATE INDEX "DiagnosticDoctorRentPayment_diagnosticId_paidAt_idx" ON "DiagnosticDoctorRentPayment"("diagnosticId", "paidAt");

ALTER TABLE "DiagnosticDoctorRent" ADD CONSTRAINT "DiagnosticDoctorRent_linkId_fkey" FOREIGN KEY ("linkId") REFERENCES "DiagnosticDoctor"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "DiagnosticDoctorRentPayment" ADD CONSTRAINT "DiagnosticDoctorRentPayment_rentId_fkey" FOREIGN KEY ("rentId") REFERENCES "DiagnosticDoctorRent"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
