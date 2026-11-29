-- CreateTable
CREATE TABLE "BloodCamp" (
    "id" TEXT NOT NULL,
    "bloodBankId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "venue" TEXT NOT NULL,
    "district" TEXT NOT NULL,
    "upazila" TEXT,
    "startsAt" TIMESTAMP(3) NOT NULL,
    "endsAt" TIMESTAMP(3) NOT NULL,
    "capacity" INTEGER NOT NULL DEFAULT 50,
    "note" TEXT,
    "status" TEXT NOT NULL DEFAULT 'OPEN',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BloodCamp_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BloodCampSignup" (
    "id" TEXT NOT NULL,
    "campId" TEXT NOT NULL,
    "donorId" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'BOOKED',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BloodCampSignup_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "BloodCamp_status_startsAt_idx" ON "BloodCamp"("status", "startsAt");

-- CreateIndex
CREATE INDEX "BloodCamp_district_startsAt_idx" ON "BloodCamp"("district", "startsAt");

-- CreateIndex
CREATE INDEX "BloodCamp_bloodBankId_idx" ON "BloodCamp"("bloodBankId");

-- CreateIndex
CREATE INDEX "BloodCampSignup_donorId_status_idx" ON "BloodCampSignup"("donorId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "BloodCampSignup_campId_donorId_key" ON "BloodCampSignup"("campId", "donorId");

-- AddForeignKey
ALTER TABLE "BloodCampSignup" ADD CONSTRAINT "BloodCampSignup_campId_fkey" FOREIGN KEY ("campId") REFERENCES "BloodCamp"("id") ON DELETE CASCADE ON UPDATE CASCADE;
