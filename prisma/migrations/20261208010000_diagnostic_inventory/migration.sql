-- CreateTable
CREATE TABLE "DiagnosticInventoryItem" (
    "id" TEXT NOT NULL,
    "diagnosticId" TEXT NOT NULL,
    "branchId" TEXT,
    "name" TEXT NOT NULL,
    "code" TEXT,
    "category" TEXT NOT NULL DEFAULT 'REAGENT',
    "unit" TEXT NOT NULL DEFAULT 'pcs',
    "minLevel" DECIMAL(14,3) NOT NULL DEFAULT 0,
    "stock" DECIMAL(14,3) NOT NULL DEFAULT 0,
    "costPerUnit" DECIMAL(12,2),
    "supplier" TEXT,
    "note" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DiagnosticInventoryItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DiagnosticInventoryBatch" (
    "id" TEXT NOT NULL,
    "diagnosticId" TEXT NOT NULL,
    "itemId" TEXT NOT NULL,
    "lotNo" TEXT,
    "expiryDate" TEXT,
    "qtyIn" DECIMAL(14,3) NOT NULL,
    "qtyLeft" DECIMAL(14,3) NOT NULL,
    "costPerUnit" DECIMAL(12,2),
    "supplier" TEXT,
    "receivedDate" TEXT NOT NULL,
    "createdBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DiagnosticInventoryBatch_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DiagnosticStockMove" (
    "id" TEXT NOT NULL,
    "diagnosticId" TEXT NOT NULL,
    "itemId" TEXT NOT NULL,
    "batchId" TEXT,
    "type" TEXT NOT NULL,
    "qty" DECIMAL(14,3) NOT NULL,
    "balanceAfter" DECIMAL(14,3) NOT NULL,
    "refType" TEXT,
    "refId" TEXT,
    "note" TEXT,
    "createdBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DiagnosticStockMove_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DiagnosticTestReagent" (
    "id" TEXT NOT NULL,
    "diagnosticId" TEXT NOT NULL,
    "testId" TEXT NOT NULL,
    "itemId" TEXT NOT NULL,
    "qtyPerTest" DECIMAL(14,3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DiagnosticTestReagent_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "DiagnosticInventoryItem_diagnosticId_isActive_idx" ON "DiagnosticInventoryItem"("diagnosticId", "isActive");

-- CreateIndex
CREATE INDEX "DiagnosticInventoryBatch_itemId_idx" ON "DiagnosticInventoryBatch"("itemId");

-- CreateIndex
CREATE INDEX "DiagnosticInventoryBatch_diagnosticId_expiryDate_idx" ON "DiagnosticInventoryBatch"("diagnosticId", "expiryDate");

-- CreateIndex
CREATE INDEX "DiagnosticStockMove_diagnosticId_createdAt_idx" ON "DiagnosticStockMove"("diagnosticId", "createdAt");

-- CreateIndex
CREATE INDEX "DiagnosticStockMove_itemId_idx" ON "DiagnosticStockMove"("itemId");

-- CreateIndex
CREATE INDEX "DiagnosticTestReagent_diagnosticId_idx" ON "DiagnosticTestReagent"("diagnosticId");

-- CreateIndex
CREATE UNIQUE INDEX "DiagnosticTestReagent_testId_itemId_key" ON "DiagnosticTestReagent"("testId", "itemId");

-- AddForeignKey
ALTER TABLE "DiagnosticInventoryItem" ADD CONSTRAINT "DiagnosticInventoryItem_diagnosticId_fkey" FOREIGN KEY ("diagnosticId") REFERENCES "Diagnostic"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DiagnosticInventoryBatch" ADD CONSTRAINT "DiagnosticInventoryBatch_diagnosticId_fkey" FOREIGN KEY ("diagnosticId") REFERENCES "Diagnostic"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DiagnosticInventoryBatch" ADD CONSTRAINT "DiagnosticInventoryBatch_itemId_fkey" FOREIGN KEY ("itemId") REFERENCES "DiagnosticInventoryItem"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DiagnosticStockMove" ADD CONSTRAINT "DiagnosticStockMove_diagnosticId_fkey" FOREIGN KEY ("diagnosticId") REFERENCES "Diagnostic"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DiagnosticStockMove" ADD CONSTRAINT "DiagnosticStockMove_itemId_fkey" FOREIGN KEY ("itemId") REFERENCES "DiagnosticInventoryItem"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DiagnosticTestReagent" ADD CONSTRAINT "DiagnosticTestReagent_diagnosticId_fkey" FOREIGN KEY ("diagnosticId") REFERENCES "Diagnostic"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DiagnosticTestReagent" ADD CONSTRAINT "DiagnosticTestReagent_itemId_fkey" FOREIGN KEY ("itemId") REFERENCES "DiagnosticInventoryItem"("id") ON DELETE CASCADE ON UPDATE CASCADE;

