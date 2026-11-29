-- CreateTable
CREATE TABLE "HospitalService" (
    "id" TEXT NOT NULL,
    "branchId" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "nameBn" TEXT,
    "description" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "HospitalService_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "HospitalService_category_isActive_idx" ON "HospitalService"("category", "isActive");

-- CreateIndex
CREATE UNIQUE INDEX "HospitalService_branchId_name_key" ON "HospitalService"("branchId", "name");

-- AddForeignKey
ALTER TABLE "HospitalService" ADD CONSTRAINT "HospitalService_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "HospitalBranch"("id") ON DELETE CASCADE ON UPDATE CASCADE;

