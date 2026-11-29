import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth/user";

export const dynamic = "force-dynamic";
const DAY = 86400000;
type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, { params }: Ctx) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  let b: any;
  try { b = await req.json(); } catch { return NextResponse.json({ error: "Invalid JSON" }, { status: 400 }); }
  const data: any = {};
  if (b?.nextDueAt !== undefined) {
    const d = new Date(b.nextDueAt);
    if (isNaN(d.getTime()) || d.getTime() < Date.now() - DAY || d.getTime() > Date.now() + 90 * DAY)
      return NextResponse.json({ error: "Next date must be within the next 90 days" }, { status: 400 });
    data.nextDueAt = d;
  }
  if (b?.intervalDays !== undefined) {
    const n = Number(b.intervalDays);
    if (!Number.isInteger(n) || n < 7 || n > 60) return NextResponse.json({ error: "Interval must be 7 to 60 days" }, { status: 400 });
    data.intervalDays = n;
  }
  if (!Object.keys(data).length) return NextResponse.json({ error: "Nothing to update" }, { status: 400 });
  try {
    const r = await prisma.bloodRegularPlan.updateMany({ where: { id, requesterId: user.id, active: true }, data });
    if (r.count === 0) return NextResponse.json({ error: "Plan not found" }, { status: 404 });
    return NextResponse.json({ success: true });
  } catch (e) {
    console.error("[BLOOD_PLAN_PATCH]", e);
    return NextResponse.json({ error: "Failed to update plan" }, { status: 500 });
  }
}

export async function DELETE(_req: Request, { params }: Ctx) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  try {
    const r = await prisma.bloodRegularPlan.updateMany({ where: { id, requesterId: user.id, active: true }, data: { active: false } });
    if (r.count === 0) return NextResponse.json({ error: "Plan not found" }, { status: 404 });
    return NextResponse.json({ success: true });
  } catch (e) {
    console.error("[BLOOD_PLAN_DELETE]", e);
    return NextResponse.json({ error: "Failed to stop plan" }, { status: 500 });
  }
}
