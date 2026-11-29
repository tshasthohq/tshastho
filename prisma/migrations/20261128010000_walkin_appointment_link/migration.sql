-- AlterTable
ALTER TABLE "WalkInEarning" ADD COLUMN     "appointmentId" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "WalkInEarning_appointmentId_key" ON "WalkInEarning"("appointmentId");

