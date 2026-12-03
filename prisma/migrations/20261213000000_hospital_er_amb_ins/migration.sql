-- CreateEnum
CREATE TYPE "HospitalErTriage" AS ENUM ('RED', 'ORANGE', 'YELLOW', 'GREEN');

-- CreateEnum
CREATE TYPE "HospitalErStatus" AS ENUM ('WAITING', 'IN_TREATMENT', 'ADMITTED', 'DISCHARGED', 'REFERRED', 'DECEASED');

-- CreateEnum
CREATE TYPE "HospitalAmbulanceType" AS ENUM ('BASIC', 'ICU', 'FREEZER');

-- CreateEnum
CREATE TYPE "HospitalAmbulanceStatus" AS ENUM ('AVAILABLE', 'ON_TRIP', 'MAINTENANCE');

-- CreateEnum
CREATE TYPE "HospitalTripStatus" AS ENUM ('REQUESTED', 'DISPATCHED', 'COMPLETED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "HospitalInsurerType" AS ENUM ('INSURANCE', 'CORPORATE');

-- CreateEnum
CREATE TYPE "HospitalClaimStatus" AS ENUM ('SUBMITTED', 'APPROVED', 'REJECTED', 'SETTLED');

-- CreateTable
CREATE TABLE "HospitalEmergencyCase" (
    "id" TEXT NOT NULL,
    "hospitalId" TEXT NOT NULL,
    "branchId" TEXT NOT NULL,
    "seq" INTEGER NOT NULL,
    "caseNo" TEXT NOT NULL,
    "patientUserId" TEXT,
    "patientName" TEXT NOT NULL,
    "patientPhone" TEXT,
    "age" INTEGER,
    "gender" TEXT,
    "complaint" TEXT NOT NULL,
    "triage" "HospitalErTriage" NOT NULL,
    "status" "HospitalErStatus" NOT NULL DEFAULT 'WAITING',
    "doctorId" TEXT,
    "vitals" JSONB,
    "notes" TEXT,
    "admissionId" TEXT,
    "invoiceId" TEXT,
    "createdById" TEXT NOT NULL,
    "arrivedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "closedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "HospitalEmergencyCase_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "HospitalAmbulance" (
    "id" TEXT NOT NULL,
    "hospitalId" TEXT NOT NULL,
    "branchId" TEXT NOT NULL,
    "regNo" TEXT NOT NULL,
    "type" "HospitalAmbulanceType" NOT NULL DEFAULT 'BASIC',
    "driverName" TEXT NOT NULL,
    "driverPhone" TEXT,
    "status" "HospitalAmbulanceStatus" NOT NULL DEFAULT 'AVAILABLE',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "HospitalAmbulance_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "HospitalAmbulanceTrip" (
    "id" TEXT NOT NULL,
    "hospitalId" TEXT NOT NULL,
    "branchId" TEXT NOT NULL,
    "seq" INTEGER NOT NULL,
    "tripNo" TEXT NOT NULL,
    "ambulanceId" TEXT NOT NULL,
    "patientUserId" TEXT,
    "patientName" TEXT NOT NULL,
    "patientPhone" TEXT,
    "pickup" TEXT NOT NULL,
    "destination" TEXT NOT NULL,
    "distanceKm" DOUBLE PRECISION,
    "fare" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "status" "HospitalTripStatus" NOT NULL DEFAULT 'REQUESTED',
    "notes" TEXT,
    "invoiceId" TEXT,
    "createdById" TEXT NOT NULL,
    "requestedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "dispatchedAt" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "HospitalAmbulanceTrip_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "HospitalInsurer" (
    "id" TEXT NOT NULL,
    "hospitalId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "type" "HospitalInsurerType" NOT NULL DEFAULT 'INSURANCE',
    "contactName" TEXT,
    "phone" TEXT,
    "email" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "HospitalInsurer_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "HospitalPatientPolicy" (
    "id" TEXT NOT NULL,
    "hospitalId" TEXT NOT NULL,
    "insurerId" TEXT NOT NULL,
    "patientUserId" TEXT,
    "patientName" TEXT NOT NULL,
    "patientPhone" TEXT,
    "policyNo" TEXT NOT NULL,
    "coveragePercent" INTEGER NOT NULL DEFAULT 100,
    "validTill" TIMESTAMP(3),
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "HospitalPatientPolicy_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "HospitalClaim" (
    "id" TEXT NOT NULL,
    "hospitalId" TEXT NOT NULL,
    "branchId" TEXT NOT NULL,
    "seq" INTEGER NOT NULL,
    "claimNo" TEXT NOT NULL,
    "invoiceId" TEXT NOT NULL,
    "insurerId" TEXT NOT NULL,
    "policyId" TEXT,
    "claimAmount" DECIMAL(12,2) NOT NULL,
    "approvedAmount" DECIMAL(12,2),
    "status" "HospitalClaimStatus" NOT NULL DEFAULT 'SUBMITTED',
    "notes" TEXT,
    "createdById" TEXT NOT NULL,
    "submittedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "resolvedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "HospitalClaim_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "HospitalEmergencyCase_hospitalId_branchId_status_idx" ON "HospitalEmergencyCase"("hospitalId", "branchId", "status");

-- CreateIndex
CREATE INDEX "HospitalEmergencyCase_patientUserId_idx" ON "HospitalEmergencyCase"("patientUserId");

-- CreateIndex
CREATE UNIQUE INDEX "HospitalEmergencyCase_branchId_seq_key" ON "HospitalEmergencyCase"("branchId", "seq");

-- CreateIndex
CREATE INDEX "HospitalAmbulance_branchId_status_idx" ON "HospitalAmbulance"("branchId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "HospitalAmbulance_hospitalId_regNo_key" ON "HospitalAmbulance"("hospitalId", "regNo");

-- CreateIndex
CREATE INDEX "HospitalAmbulanceTrip_hospitalId_branchId_status_idx" ON "HospitalAmbulanceTrip"("hospitalId", "branchId", "status");

-- CreateIndex
CREATE INDEX "HospitalAmbulanceTrip_ambulanceId_idx" ON "HospitalAmbulanceTrip"("ambulanceId");

-- CreateIndex
CREATE UNIQUE INDEX "HospitalAmbulanceTrip_branchId_seq_key" ON "HospitalAmbulanceTrip"("branchId", "seq");

-- CreateIndex
CREATE UNIQUE INDEX "HospitalInsurer_hospitalId_name_key" ON "HospitalInsurer"("hospitalId", "name");

-- CreateIndex
CREATE INDEX "HospitalPatientPolicy_hospitalId_patientUserId_idx" ON "HospitalPatientPolicy"("hospitalId", "patientUserId");

-- CreateIndex
CREATE UNIQUE INDEX "HospitalPatientPolicy_insurerId_policyNo_key" ON "HospitalPatientPolicy"("insurerId", "policyNo");

-- CreateIndex
CREATE INDEX "HospitalClaim_hospitalId_status_idx" ON "HospitalClaim"("hospitalId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "HospitalClaim_hospitalId_seq_key" ON "HospitalClaim"("hospitalId", "seq");

-- CreateIndex
CREATE UNIQUE INDEX "HospitalClaim_invoiceId_key" ON "HospitalClaim"("invoiceId");

-- AddForeignKey
ALTER TABLE "HospitalEmergencyCase" ADD CONSTRAINT "HospitalEmergencyCase_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "HospitalBranch"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HospitalAmbulance" ADD CONSTRAINT "HospitalAmbulance_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "HospitalBranch"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HospitalAmbulanceTrip" ADD CONSTRAINT "HospitalAmbulanceTrip_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "HospitalBranch"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HospitalAmbulanceTrip" ADD CONSTRAINT "HospitalAmbulanceTrip_ambulanceId_fkey" FOREIGN KEY ("ambulanceId") REFERENCES "HospitalAmbulance"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HospitalInsurer" ADD CONSTRAINT "HospitalInsurer_hospitalId_fkey" FOREIGN KEY ("hospitalId") REFERENCES "Hospital"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HospitalPatientPolicy" ADD CONSTRAINT "HospitalPatientPolicy_insurerId_fkey" FOREIGN KEY ("insurerId") REFERENCES "HospitalInsurer"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HospitalClaim" ADD CONSTRAINT "HospitalClaim_insurerId_fkey" FOREIGN KEY ("insurerId") REFERENCES "HospitalInsurer"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HospitalClaim" ADD CONSTRAINT "HospitalClaim_policyId_fkey" FOREIGN KEY ("policyId") REFERENCES "HospitalPatientPolicy"("id") ON DELETE SET NULL ON UPDATE CASCADE;

