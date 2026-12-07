-- CreateEnum
CREATE TYPE "HospitalStockMoveType" AS ENUM ('RECEIVE', 'ISSUE', 'ADJUST', 'DISPENSE');

-- CreateTable
CREATE TABLE "HospitalStockItem" (
    "id" TEXT NOT NULL,
    "hospitalId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "nameKey" TEXT NOT NULL,
    "category" TEXT,
    "unit" TEXT NOT NULL DEFAULT 'pcs',
    "reorderLevel" INTEGER NOT NULL DEFAULT 0,
    "unitCost" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "HospitalStockItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "HospitalStockBalance" (
    "id" TEXT NOT NULL,
    "itemId" TEXT NOT NULL,
    "branchId" TEXT NOT NULL,
    "qty" INTEGER NOT NULL DEFAULT 0,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "HospitalStockBalance_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "HospitalStockMove" (
    "id" TEXT NOT NULL,
    "hospitalId" TEXT NOT NULL,
    "itemId" TEXT NOT NULL,
    "branchId" TEXT NOT NULL,
    "type" "HospitalStockMoveType" NOT NULL,
    "qty" INTEGER NOT NULL,
    "balanceAfter" INTEGER NOT NULL,
    "reason" TEXT,
    "refType" TEXT,
    "refId" TEXT,
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "HospitalStockMove_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "HospitalStockItem_hospitalId_isActive_idx" ON "HospitalStockItem"("hospitalId", "isActive");

-- CreateIndex
CREATE UNIQUE INDEX "HospitalStockItem_hospitalId_nameKey_key" ON "HospitalStockItem"("hospitalId", "nameKey");

-- CreateIndex
CREATE INDEX "HospitalStockBalance_branchId_idx" ON "HospitalStockBalance"("branchId");

-- CreateIndex
CREATE UNIQUE INDEX "HospitalStockBalance_itemId_branchId_key" ON "HospitalStockBalance"("itemId", "branchId");

-- CreateIndex
CREATE INDEX "HospitalStockMove_itemId_createdAt_idx" ON "HospitalStockMove"("itemId", "createdAt");

-- CreateIndex
CREATE INDEX "HospitalStockMove_hospitalId_branchId_createdAt_idx" ON "HospitalStockMove"("hospitalId", "branchId", "createdAt");

-- AddForeignKey
ALTER TABLE "HospitalStockItem" ADD CONSTRAINT "HospitalStockItem_hospitalId_fkey" FOREIGN KEY ("hospitalId") REFERENCES "Hospital"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HospitalStockBalance" ADD CONSTRAINT "HospitalStockBalance_itemId_fkey" FOREIGN KEY ("itemId") REFERENCES "HospitalStockItem"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HospitalStockBalance" ADD CONSTRAINT "HospitalStockBalance_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "HospitalBranch"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HospitalStockMove" ADD CONSTRAINT "HospitalStockMove_itemId_fkey" FOREIGN KEY ("itemId") REFERENCES "HospitalStockItem"("id") ON DELETE CASCADE ON UPDATE CASCADE;

