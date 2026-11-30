-- CreateTable
CREATE TABLE "DiagnosticBooking" (
    "id" TEXT NOT NULL,
    "diagnosticId" TEXT NOT NULL,
    "branchId" TEXT,
    "bookingNo" TEXT NOT NULL,
    "userId" TEXT,
    "name" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "age" INTEGER,
    "gender" TEXT,
    "address" TEXT,
    "homeCollection" BOOLEAN NOT NULL DEFAULT false,
    "preferredDate" TEXT NOT NULL,
    "preferredSlot" TEXT,
    "note" TEXT,
    "items" JSONB NOT NULL,
    "total" DECIMAL(65,30) NOT NULL DEFAULT 0,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "orderId" TEXT,
    "cancelReason" TEXT,
    "handledBy" TEXT,
    "handledAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DiagnosticBooking_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "DiagnosticBooking_diagnosticId_status_idx" ON "DiagnosticBooking"("diagnosticId", "status");

-- CreateIndex
CREATE INDEX "DiagnosticBooking_diagnosticId_preferredDate_idx" ON "DiagnosticBooking"("diagnosticId", "preferredDate");

-- CreateIndex
CREATE INDEX "DiagnosticBooking_userId_idx" ON "DiagnosticBooking"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "DiagnosticBooking_diagnosticId_bookingNo_key" ON "DiagnosticBooking"("diagnosticId", "bookingNo");

-- AddForeignKey
ALTER TABLE "DiagnosticBooking" ADD CONSTRAINT "DiagnosticBooking_diagnosticId_fkey" FOREIGN KEY ("diagnosticId") REFERENCES "Diagnostic"("id") ON DELETE CASCADE ON UPDATE CASCADE;

