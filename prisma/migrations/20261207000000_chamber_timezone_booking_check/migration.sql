-- Idempotent: safe where these were already applied by hand.
ALTER TABLE "DoctorChamber" ADD COLUMN IF NOT EXISTS "timezone" TEXT NOT NULL DEFAULT 'Asia/Dhaka';

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'DoctorSchedule_bookingMode_chk') THEN
    ALTER TABLE "DoctorSchedule"
      ADD CONSTRAINT "DoctorSchedule_bookingMode_chk"
      CHECK ("bookingMode" IN ('SLOT','SERIAL')) NOT VALID;
  END IF;
END $$;
