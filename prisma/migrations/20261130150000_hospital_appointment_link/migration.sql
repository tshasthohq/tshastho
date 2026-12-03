-- CreateEnum
CREATE TYPE "HospitalQueueStatus" AS ENUM ('WAITING', 'IN_CONSULTATION', 'DONE', 'SKIPPED');

-- CreateTable
CREATE TABLE "HospitalAppointment" (
    "id" TEXT NOT NULL,
    "appointmentId" TEXT NOT NULL,
    "hospitalId" TEXT NOT NULL,
    "branchId" TEXT NOT NULL,
    "doctorId" TEXT NOT NULL,
    "queueDate" TEXT NOT NULL,
    "tokenNo" INTEGER NOT NULL,
    "queueStatus" "HospitalQueueStatus" NOT NULL DEFAULT 'WAITING',
    "checkedInAt" TIMESTAMP(3),
    "calledAt" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "HospitalAppointment_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "HospitalAppointment_appointmentId_key" ON "HospitalAppointment"("appointmentId");

-- CreateIndex
CREATE INDEX "HospitalAppointment_hospitalId_branchId_queueDate_queueStat_idx" ON "HospitalAppointment"("hospitalId", "branchId", "queueDate", "queueStatus");

-- CreateIndex
CREATE UNIQUE INDEX "HospitalAppointment_branchId_doctorId_queueDate_tokenNo_key" ON "HospitalAppointment"("branchId", "doctorId", "queueDate", "tokenNo");

-- AddForeignKey
ALTER TABLE "HospitalAppointment" ADD CONSTRAINT "HospitalAppointment_appointmentId_fkey" FOREIGN KEY ("appointmentId") REFERENCES "Appointment"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HospitalAppointment" ADD CONSTRAINT "HospitalAppointment_hospitalId_fkey" FOREIGN KEY ("hospitalId") REFERENCES "Hospital"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HospitalAppointment" ADD CONSTRAINT "HospitalAppointment_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "HospitalBranch"("id") ON DELETE CASCADE ON UPDATE CASCADE;

