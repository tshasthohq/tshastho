-- CreateTable
CREATE TABLE "DoctorPracticeSettings" (
    "id" TEXT NOT NULL,
    "doctorId" TEXT NOT NULL,
    "regionCode" TEXT NOT NULL DEFAULT 'BD',
    "currency" TEXT NOT NULL DEFAULT 'BDT',
    "timezone" TEXT NOT NULL DEFAULT 'Asia/Dhaka',
    "dateFormat" TEXT NOT NULL DEFAULT 'DD/MM/YYYY',
    "language" TEXT NOT NULL DEFAULT 'bn',
    "defaultBookingMode" TEXT NOT NULL DEFAULT 'SERIAL',
    "feeCollector" TEXT NOT NULL DEFAULT 'RECEPTION',
    "reportVisitFreeDays" INTEGER NOT NULL DEFAULT 7,
    "agentCommissionEnabled" BOOLEAN NOT NULL DEFAULT false,
    "licenseNumber" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DoctorPracticeSettings_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "DoctorPracticeSettings_doctorId_key" ON "DoctorPracticeSettings"("doctorId");

-- AddForeignKey
ALTER TABLE "DoctorPracticeSettings" ADD CONSTRAINT "DoctorPracticeSettings_doctorId_fkey" FOREIGN KEY ("doctorId") REFERENCES "Doctor"("id") ON DELETE CASCADE ON UPDATE CASCADE;

