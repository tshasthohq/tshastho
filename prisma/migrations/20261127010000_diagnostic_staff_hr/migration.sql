-- CreateTable
CREATE TABLE "DiagnosticHrPolicy" (
    "id" TEXT NOT NULL,
    "diagnosticId" TEXT NOT NULL,
    "scope" TEXT NOT NULL,
    "scopeId" TEXT,
    "effectiveFrom" VARCHAR(10) NOT NULL,
    "config" JSONB NOT NULL,
    "note" TEXT,
    "createdBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DiagnosticHrPolicy_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DiagnosticBranchGeo" (
    "id" TEXT NOT NULL,
    "diagnosticId" TEXT NOT NULL,
    "branchId" TEXT NOT NULL,
    "lat" DOUBLE PRECISION NOT NULL,
    "lng" DOUBLE PRECISION NOT NULL,
    "radiusM" INTEGER NOT NULL DEFAULT 100,
    "qrSecret" TEXT,
    "updatedBy" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DiagnosticBranchGeo_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DiagnosticStaffProfile" (
    "id" TEXT NOT NULL,
    "diagnosticId" TEXT NOT NULL,
    "staffId" TEXT NOT NULL,
    "photoUrl" TEXT,
    "gender" TEXT,
    "dob" VARCHAR(10),
    "bloodGroup" TEXT,
    "nid" TEXT,
    "address" TEXT,
    "emergencyName" TEXT,
    "emergencyPhone" TEXT,
    "designation" TEXT,
    "joinDate" VARCHAR(10),
    "probationEnd" VARCHAR(10),
    "licenseBody" TEXT,
    "licenseNo" TEXT,
    "licenseExpiry" VARCHAR(10),
    "employmentStatus" TEXT NOT NULL DEFAULT 'ACTIVE',
    "exitDate" VARCHAR(10),
    "exitReason" TEXT,
    "updatedBy" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DiagnosticStaffProfile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DiagnosticStaffDocument" (
    "id" TEXT NOT NULL,
    "diagnosticId" TEXT NOT NULL,
    "staffId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "fileUrl" TEXT NOT NULL,
    "expiryDate" VARCHAR(10),
    "createdBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "voidedAt" TIMESTAMP(3),
    "voidedBy" TEXT,

    CONSTRAINT "DiagnosticStaffDocument_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DiagnosticSalaryStructure" (
    "id" TEXT NOT NULL,
    "diagnosticId" TEXT NOT NULL,
    "staffId" TEXT NOT NULL,
    "effectiveFrom" VARCHAR(10) NOT NULL,
    "salaryType" TEXT NOT NULL,
    "basic" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "houseRent" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "medical" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "conveyance" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "otherAllow" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "dailyRate" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "hourlyRate" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "shiftRate" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "reason" TEXT,
    "createdBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DiagnosticSalaryStructure_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DiagnosticShift" (
    "id" TEXT NOT NULL,
    "diagnosticId" TEXT NOT NULL,
    "branchId" TEXT,
    "name" TEXT NOT NULL,
    "startTime" VARCHAR(5) NOT NULL,
    "endTime" VARCHAR(5) NOT NULL,
    "graceMin" INTEGER NOT NULL DEFAULT 10,
    "isNight" BOOLEAN NOT NULL DEFAULT false,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DiagnosticShift_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DiagnosticRoster" (
    "id" TEXT NOT NULL,
    "diagnosticId" TEXT NOT NULL,
    "staffId" TEXT NOT NULL,
    "branchId" TEXT,
    "date" VARCHAR(10) NOT NULL,
    "shiftId" TEXT,
    "isOff" BOOLEAN NOT NULL DEFAULT false,
    "createdBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DiagnosticRoster_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DiagnosticAttendance" (
    "id" TEXT NOT NULL,
    "diagnosticId" TEXT NOT NULL,
    "staffId" TEXT NOT NULL,
    "branchId" TEXT,
    "date" VARCHAR(10) NOT NULL,
    "shiftId" TEXT,
    "checkIn" TIMESTAMP(3),
    "checkOut" TIMESTAMP(3),
    "method" TEXT NOT NULL DEFAULT 'SELFIE_GPS',
    "inLat" DOUBLE PRECISION,
    "inLng" DOUBLE PRECISION,
    "outLat" DOUBLE PRECISION,
    "outLng" DOUBLE PRECISION,
    "inSelfie" TEXT,
    "outSelfie" TEXT,
    "inDistanceM" INTEGER,
    "outDistanceM" INTEGER,
    "deviceId" TEXT,
    "flags" JSONB,
    "status" TEXT NOT NULL DEFAULT 'PRESENT',
    "lateMin" INTEGER NOT NULL DEFAULT 0,
    "earlyMin" INTEGER NOT NULL DEFAULT 0,
    "workedMin" INTEGER NOT NULL DEFAULT 0,
    "overtimeMin" INTEGER NOT NULL DEFAULT 0,
    "note" TEXT,
    "isManual" BOOLEAN NOT NULL DEFAULT false,
    "editedBy" TEXT,
    "editReason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DiagnosticAttendance_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DiagnosticLeaveType" (
    "id" TEXT NOT NULL,
    "diagnosticId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "daysPerYear" DECIMAL(5,1) NOT NULL DEFAULT 0,
    "isPaid" BOOLEAN NOT NULL DEFAULT true,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DiagnosticLeaveType_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DiagnosticLeave" (
    "id" TEXT NOT NULL,
    "diagnosticId" TEXT NOT NULL,
    "staffId" TEXT NOT NULL,
    "leaveTypeId" TEXT NOT NULL,
    "fromDate" VARCHAR(10) NOT NULL,
    "toDate" VARCHAR(10) NOT NULL,
    "days" DECIMAL(5,1) NOT NULL,
    "reason" TEXT,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "decidedBy" TEXT,
    "decidedAt" TIMESTAMP(3),
    "decisionNote" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DiagnosticLeave_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DiagnosticHoliday" (
    "id" TEXT NOT NULL,
    "diagnosticId" TEXT NOT NULL,
    "date" VARCHAR(10) NOT NULL,
    "name" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DiagnosticHoliday_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "DiagnosticHrPolicy_diagnosticId_scope_scopeId_effectiveFrom_idx" ON "DiagnosticHrPolicy"("diagnosticId", "scope", "scopeId", "effectiveFrom");

-- CreateIndex
CREATE UNIQUE INDEX "DiagnosticBranchGeo_branchId_key" ON "DiagnosticBranchGeo"("branchId");

-- CreateIndex
CREATE INDEX "DiagnosticBranchGeo_diagnosticId_idx" ON "DiagnosticBranchGeo"("diagnosticId");

-- CreateIndex
CREATE UNIQUE INDEX "DiagnosticStaffProfile_staffId_key" ON "DiagnosticStaffProfile"("staffId");

-- CreateIndex
CREATE INDEX "DiagnosticStaffProfile_diagnosticId_idx" ON "DiagnosticStaffProfile"("diagnosticId");

-- CreateIndex
CREATE INDEX "DiagnosticStaffDocument_diagnosticId_staffId_idx" ON "DiagnosticStaffDocument"("diagnosticId", "staffId");

-- CreateIndex
CREATE INDEX "DiagnosticSalaryStructure_diagnosticId_staffId_effectiveFro_idx" ON "DiagnosticSalaryStructure"("diagnosticId", "staffId", "effectiveFrom");

-- CreateIndex
CREATE INDEX "DiagnosticShift_diagnosticId_branchId_idx" ON "DiagnosticShift"("diagnosticId", "branchId");

-- CreateIndex
CREATE INDEX "DiagnosticRoster_diagnosticId_date_idx" ON "DiagnosticRoster"("diagnosticId", "date");

-- CreateIndex
CREATE UNIQUE INDEX "DiagnosticRoster_staffId_date_key" ON "DiagnosticRoster"("staffId", "date");

-- CreateIndex
CREATE INDEX "DiagnosticAttendance_diagnosticId_date_idx" ON "DiagnosticAttendance"("diagnosticId", "date");

-- CreateIndex
CREATE INDEX "DiagnosticAttendance_diagnosticId_branchId_date_idx" ON "DiagnosticAttendance"("diagnosticId", "branchId", "date");

-- CreateIndex
CREATE UNIQUE INDEX "DiagnosticAttendance_staffId_date_key" ON "DiagnosticAttendance"("staffId", "date");

-- CreateIndex
CREATE INDEX "DiagnosticLeaveType_diagnosticId_idx" ON "DiagnosticLeaveType"("diagnosticId");

-- CreateIndex
CREATE INDEX "DiagnosticLeave_diagnosticId_staffId_idx" ON "DiagnosticLeave"("diagnosticId", "staffId");

-- CreateIndex
CREATE INDEX "DiagnosticLeave_diagnosticId_status_idx" ON "DiagnosticLeave"("diagnosticId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "DiagnosticHoliday_diagnosticId_date_key" ON "DiagnosticHoliday"("diagnosticId", "date");

