ALTER TABLE "DiagnosticOrder" ADD COLUMN     "corporateId" TEXT;

CREATE TABLE "DiagnosticCorporate" (
    "id" TEXT NOT NULL,
    "diagnosticId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "kind" TEXT NOT NULL DEFAULT 'CORPORATE',
    "contactName" TEXT,
    "phone" TEXT,
    "email" TEXT,
    "address" TEXT,
    "binNo" TEXT,
    "discountPercent" DECIMAL(5,2) NOT NULL DEFAULT 0,
    "creditLimit" DECIMAL(14,2),
    "termDays" INTEGER NOT NULL DEFAULT 30,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdBy" TEXT,
    "updatedBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DiagnosticCorporate_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "DiagnosticCorporateInvoice" (
    "id" TEXT NOT NULL,
    "diagnosticId" TEXT NOT NULL,
    "corporateId" TEXT NOT NULL,
    "invoiceNo" TEXT NOT NULL,
    "periodFrom" TIMESTAMP(3) NOT NULL,
    "periodTo" TIMESTAMP(3) NOT NULL,
    "subtotal" DECIMAL(14,2) NOT NULL,
    "vatPercent" DECIMAL(5,2) NOT NULL DEFAULT 0,
    "vatAmount" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "total" DECIMAL(14,2) NOT NULL,
    "paid" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "status" TEXT NOT NULL DEFAULT 'OPEN',
    "sellerBin" TEXT,
    "note" TEXT,
    "dueDate" TIMESTAMP(3),
    "orderIds" TEXT[],
    "voidedAt" TIMESTAMP(3),
    "voidReason" TEXT,
    "createdBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DiagnosticCorporateInvoice_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "DiagnosticCorporatePayment" (
    "id" TEXT NOT NULL,
    "diagnosticId" TEXT NOT NULL,
    "invoiceId" TEXT NOT NULL,
    "amount" DECIMAL(14,2) NOT NULL,
    "method" TEXT NOT NULL DEFAULT 'BANK',
    "reference" TEXT,
    "note" TEXT,
    "receivedBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DiagnosticCorporatePayment_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "DiagnosticCorporate_diagnosticId_isActive_idx" ON "DiagnosticCorporate"("diagnosticId", "isActive");

CREATE INDEX "DiagnosticCorporateInvoice_corporateId_status_idx" ON "DiagnosticCorporateInvoice"("corporateId", "status");

CREATE UNIQUE INDEX "DiagnosticCorporateInvoice_diagnosticId_invoiceNo_key" ON "DiagnosticCorporateInvoice"("diagnosticId", "invoiceNo");

CREATE INDEX "DiagnosticCorporatePayment_invoiceId_idx" ON "DiagnosticCorporatePayment"("invoiceId");

CREATE INDEX "DiagnosticOrder_corporateId_idx" ON "DiagnosticOrder"("corporateId");

ALTER TABLE "DiagnosticCorporateInvoice" ADD CONSTRAINT "DiagnosticCorporateInvoice_corporateId_fkey" FOREIGN KEY ("corporateId") REFERENCES "DiagnosticCorporate"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "DiagnosticCorporatePayment" ADD CONSTRAINT "DiagnosticCorporatePayment_invoiceId_fkey" FOREIGN KEY ("invoiceId") REFERENCES "DiagnosticCorporateInvoice"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
