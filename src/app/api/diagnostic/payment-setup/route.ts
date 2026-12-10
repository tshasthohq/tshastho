import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { diagCtx } from "@/lib/diagnostic/api";
import { writeAudit } from "@/lib/diagnostic/audit";

const Body = z.object({
  bkashNo: z.string().trim().max(20).optional().nullable(),
  bkashType: z.enum(["PERSONAL", "MERCHANT"]).optional().nullable(),
  nagadNo: z.string().trim().max(20).optional().nullable(),
  nagadType: z.enum(["PERSONAL", "MERCHANT"]).optional().nullable(),
  instructions: z.string().trim().max(500).optional().nullable(),
  isActive: z.boolean(),
});

export async function GET() {
  const c: any = await diagCtx(true);
  if (c.error) return c.error;
  const s = await prisma.diagnosticPaymentSetting.findUnique({ where: { diagnosticId: c.diagnostic.id } });
  return NextResponse.json({ setting: s, liveReady: !!(process.env.BKASH_APP_KEY && process.env.BKASH_APP_SECRET) });
}

export async function POST(req: Request) {
  const c: any = await diagCtx(true);
  if (c.error) return c.error;
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ message: "Invalid information" }, { status: 400 });
  const d = p.data;
  if (d.isActive && !d.bkashNo && !d.nagadNo) return NextResponse.json({ message: "Provide at least one number to enable" }, { status: 400 });
  const data = { bkashNo: d.bkashNo || null, bkashType: d.bkashType || null, nagadNo: d.nagadNo || null, nagadType: d.nagadType || null, instructions: d.instructions || null, isActive: d.isActive, updatedBy: c.user.id as string };
  await prisma.diagnosticPaymentSetting.upsert({
    where: { diagnosticId: c.diagnostic.id },
    update: data,
    create: { diagnosticId: c.diagnostic.id, ...data },
  });
  await writeAudit(prisma, { diagnosticId: c.diagnostic.id, entity: "SETTINGS", entityId: "payment-setup", entityLabel: "Online payment setup", action: "UPDATE", user: c.user, reason: d.isActive ? "on" : "off" } as any).catch(() => {});
  return NextResponse.json({ success: true });
}
