import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth/guards";
import { DOCTOR_SUB_KEY, doctorSubscriptionEnforced } from "@/lib/doctor-access";

export async function GET() {
  const auth = await requireRole(["SUPER_ADMIN"]);
  if (auth.error) return auth.error;
  return NextResponse.json({ success: true, enforced: await doctorSubscriptionEnforced() });
}

export async function PUT(req: Request) {
  const auth = await requireRole(["SUPER_ADMIN"]);
  if (auth.error) return auth.error;
  const p = z.object({ enforced: z.boolean() }).safeParse(await req.json().catch(() => ({})));
  if (!p.success) return NextResponse.json({ message: "Data thik nai" }, { status: 400 });
  const value = p.data.enforced ? "true" : "false";
  await prisma.systemSetting.upsert({ where: { key: DOCTOR_SUB_KEY }, update: { value }, create: { key: DOCTOR_SUB_KEY, value } });
  return NextResponse.json({ success: true, enforced: p.data.enforced });
}
