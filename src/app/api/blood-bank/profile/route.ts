import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth/guards";
import { clean, BD_PHONE } from "@/lib/blood";
import { logAction } from "@/lib/blood-bank";

export const dynamic = "force-dynamic";
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const SELECT = {
  id: true, name: true, phone: true, address: true, area: true, district: true,
  dghsLicense: true, is24h: true, openTime: true, closeTime: true, isOpen: true,
} as const;
const tidy = (v: unknown, max: number) => clean(v, max).replace(/\s*,\s*/g, ", ").replace(/\s+/g, " ").trim();

export async function GET() {
  const auth = await requireRole(["BLOOD_BANK_OWNER"]);
  if (auth.error) return auth.error;
  try {
    const bank = await prisma.bloodBank.findUnique({ where: { userId: auth.user.id }, select: SELECT });
    if (!bank) return NextResponse.json({ error: "Blood bank profile not found" }, { status: 404 });
    return NextResponse.json({ bank });
  } catch (e) {
    console.error("[BLOOD_PROFILE_GET]", e);
    return NextResponse.json({ error: "Failed to load profile" }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  const auth = await requireRole(["BLOOD_BANK_OWNER"]);
  if (auth.error) return auth.error;
  try {
    const b = await req.json().catch(() => ({}));
    const bank = await prisma.bloodBank.findUnique({ where: { userId: auth.user.id }, select: { id: true } });
    if (!bank) return NextResponse.json({ error: "Blood bank profile not found" }, { status: 404 });

    const data: Record<string, any> = {};

    if (b.phone !== undefined) {
      const phone = clean(b.phone, 20).replace(/[\s-]/g, "");
      if (!BD_PHONE.test(phone)) return NextResponse.json({ error: "Enter a valid Bangladeshi phone number" }, { status: 400 });
      data.phone = phone;
    }
    if (b.address !== undefined) {
      const address = tidy(b.address, 200);
      if (address.length < 5) return NextResponse.json({ error: "Address is too short" }, { status: 400 });
      data.address = address;
    }
    if (b.area !== undefined) data.area = tidy(b.area, 100) || null;
    if (typeof b.isOpen === "boolean") data.isOpen = b.isOpen;

    if (typeof b.is24h === "boolean") {
      data.is24h = b.is24h;
      if (b.is24h) { data.openTime = null; data.closeTime = null; }
    }
    if (data.is24h !== true) {
      for (const k of ["openTime", "closeTime"] as const) {
        if (b[k] === undefined) continue;
        const v = clean(b[k], 5);
        if (v && !TIME.test(v)) return NextResponse.json({ error: "Use a valid time, for example 09:00" }, { status: 400 });
        data[k] = v || null;
      }
    }

    if (Object.keys(data).length === 0) return NextResponse.json({ error: "Nothing to update" }, { status: 400 });

    await prisma.bloodBank.update({ where: { id: bank.id }, data });
    await logAction(bank.id, auth.user.id, "PROFILE_UPDATED", Object.keys(data).join(", "));
    const updated = await prisma.bloodBank.findUnique({ where: { id: bank.id }, select: SELECT });
    return NextResponse.json({ success: true, bank: updated });
  } catch (e) {
    console.error("[BLOOD_PROFILE_PATCH]", e);
    return NextResponse.json({ error: "Failed to save profile" }, { status: 500 });
  }
}
