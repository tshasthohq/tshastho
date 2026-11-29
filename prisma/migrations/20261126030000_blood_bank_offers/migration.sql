-- CreateEnum
CREATE TYPE "BloodOfferStatus" AS ENUM ('ACTIVE', 'WITHDRAWN');

-- CreateTable
CREATE TABLE "BloodBankOffer" (
    "id" TEXT NOT NULL,
    "requestId" TEXT NOT NULL,
    "bloodBankId" TEXT NOT NULL,
    "units" INTEGER NOT NULL DEFAULT 1,
    "message" TEXT,
    "status" "BloodOfferStatus" NOT NULL DEFAULT 'ACTIVE',
    "holdUntil" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BloodBankOffer_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "BloodBankOffer_bloodBankId_status_idx" ON "BloodBankOffer"("bloodBankId", "status");

-- CreateIndex
CREATE INDEX "BloodBankOffer_requestId_status_idx" ON "BloodBankOffer"("requestId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "BloodBankOffer_requestId_bloodBankId_key" ON "BloodBankOffer"("requestId", "bloodBankId");

-- AddForeignKey
ALTER TABLE "BloodBankOffer" ADD CONSTRAINT "BloodBankOffer_requestId_fkey" FOREIGN KEY ("requestId") REFERENCES "BloodRequest"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BloodBankOffer" ADD CONSTRAINT "BloodBankOffer_bloodBankId_fkey" FOREIGN KEY ("bloodBankId") REFERENCES "BloodBank"("id") ON DELETE CASCADE ON UPDATE CASCADE;
