-- AlterTable
ALTER TABLE "Appointment" ADD COLUMN     "arrivedAt" TIMESTAMP(3),
ADD COLUMN     "bookedById" TEXT,
ADD COLUMN     "collectedAt" TIMESTAMP(3),
ADD COLUMN     "collectedById" TEXT,
ADD COLUMN     "feeCollected" DECIMAL(65,30),
ADD COLUMN     "localPatientId" TEXT,
ADD COLUMN     "walkInName" TEXT,
ADD COLUMN     "walkInPhone" TEXT;

-- CreateIndex
CREATE INDEX "Appointment_localPatientId_idx" ON "Appointment"("localPatientId");

-- AddForeignKey
ALTER TABLE "Appointment" ADD CONSTRAINT "Appointment_localPatientId_fkey" FOREIGN KEY ("localPatientId") REFERENCES "LocalPatient"("id") ON DELETE SET NULL ON UPDATE CASCADE;

