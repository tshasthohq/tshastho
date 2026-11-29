-- CreateTable
CREATE TABLE "BloodRegularPlan" (
    "id" TEXT NOT NULL,
    "requesterId" TEXT NOT NULL,
    "patientName" TEXT NOT NULL,
    "bloodGroup" "BloodGroup" NOT NULL,
    "component" TEXT NOT NULL DEFAULT 'WHOLE_BLOOD',
    "units" INTEGER NOT NULL DEFAULT 1,
    "hospital" TEXT NOT NULL,
    "division" TEXT NOT NULL,
    "district" TEXT NOT NULL,
    "upazila" TEXT,
    "contactPhone" TEXT NOT NULL,
    "intervalDays" INTEGER NOT NULL,
    "nextDueAt" TIMESTAMP(3) NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BloodRegularPlan_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "BloodRegularPlan_requesterId_active_idx" ON "BloodRegularPlan"("requesterId", "active");

-- CreateIndex
CREATE INDEX "BloodRegularPlan_active_nextDueAt_idx" ON "BloodRegularPlan"("active", "nextDueAt");
