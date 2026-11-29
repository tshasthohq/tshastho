import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth/user";
import { parseGroup, clean, BD_PHONE } from "@/lib/blood";

export const dynamic = "force-dynamic";
const DAY = 86400000;
const MAX_ACTIVE = 2;

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const plans = await prisma.bloodRegularPlan.findMany({
      where: { requesterId: user.id, active: true },
      orderBy: { nextDueAt: "asc" },
    });
    return NextResponse.json({ plans }, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    console.error("[BLOOD_PLANS_GET]", e);
    return NextResponse.json({ error: "Failed to load plans" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  let b: any;
  try { b = await req.json(); } catch { return NextResponse.json({ error: "Invalid JSON" }, { status: 400 }); }

  const patientName = clean(b?.patientName, 80);
  const bloodGroup = parseGroup(b?.bloodGroup);
  const component = ["WHOLE_BLOOD", "PLATELET", "PLASMA"].includes(b?.component) ? b.component : "WHOLE_BLOOD";
  const units = Math.min(4, Math.max(1, Number(b?.units) || 1));
  const hospital = clean(b?.hospital, 160);
  const division = clean(b?.division);
  const district = clean(b?.district);
  const upazila = clean(b?.upazila) || null;
  const contactPhone = clean(b?.contactPhone, 20).replace(/[\s-]/g, "");
  const intervalDays = Number(b?.intervalDays);
  const nextDueAt = new Date(b?.nextDueAt);

  if (!patientName || patientName.length < 2) return NextResponse.json({ error: "Patient name is required" }, { status: 400 });
  if (!bloodGroup || hospital.length < 3 || !division || !district) return NextResponse.json({ error: "Blood group, hospital and location are required" }, { status: 400 });
  if (b?.confirmGenuine !== true) return NextResponse.json({ error: "Please confirm this plan is genuine" }, { status: 400 });
  if (!BD_PHONE.test(contactPhone)) return NextResponse.json({ error: "Enter a valid Bangladeshi phone number" }, { status: 400 });
  if (!Number.isInteger(intervalDays) || intervalDays < 7 || intervalDays > 60) return NextResponse.json({ error: "Interval must be 7 to 60 days" }, { status: 400 });
  if (isNaN(nextDueAt.getTime()) || nextDueAt.getTime() < Date.now() - DAY || nextDueAt.getTime() > Date.now() + 90 * DAY)
    return NextResponse.json({ error: "Next date must be within the next 90 days" }, { status: 400 });

  try {
    const active = await prisma.bloodRegularPlan.count({ where: { requesterId: user.id, active: true } });
    if (active >= MAX_ACTIVE) return NextResponse.json({ error: `You can keep up to ${MAX_ACTIVE} active plans` }, { status: 429 });
    const plan = await prisma.bloodRegularPlan.create({
      data: { requesterId: user.id, patientName, bloodGroup, component, units, hospital, division, district, upazila, contactPhone, intervalDays, nextDueAt },
    });
    return NextResponse.json({ success: true, plan }, { status: 201 });
  } catch (e) {
    console.error("[BLOOD_PLANS_POST]", e);
    return NextResponse.json({ error: "Failed to save plan" }, { status: 500 });
  }
}
