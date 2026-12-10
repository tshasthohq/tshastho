import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { diagCtx } from "@/lib/diagnostic/api";
import { writeAudit } from "@/lib/diagnostic/audit";

export async function GET() {
  const c = await diagCtx();
  if (c.error) return c.error;
  const d: any = c.diagnostic;
  return NextResponse.json({
    success: true,
    center: { id: d.id, name: d.centerName, address: d.address, city: d.city, phone: d.phone, logo: d.logo || null, memoPolicy: (d.metadata as any)?.memoPolicy || null },
  });
}

const schema = z.object({
  logo: z.string().trim().max(600).nullable().optional(),
  memoPolicy: z.string().max(1200).nullable().optional(),
  reason: z.string().optional(),
});

export async function PATCH(req: Request) {
  const c = await diagCtx(true);
  if (c.error) return c.error;
  const parsed = schema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ message: "Invalid data" }, { status: 400 });

  const before: any = c.diagnostic;
  const data: any = {};
  const changes: any[] = [];
  const out: any = { success: true };

  if (parsed.data.logo !== undefined) {
    const logo = parsed.data.logo || null;
    if (logo && !/^https?:\/\//i.test(logo)) return NextResponse.json({ message: "Invalid logo URL" }, { status: 400 });
    data.logo = logo;
    out.logo = logo;
    if ((before.logo || null) !== logo) {
      changes.push({ field: "Center logo", from: before.logo ? "uploaded" : null, to: logo ? (before.logo ? "changed" : "uploaded") : "removed" });
    }
  }

  if (parsed.data.memoPolicy !== undefined) {
    const policy = (parsed.data.memoPolicy || "").trim() || null;
    const meta: any = before.metadata && typeof before.metadata === "object" ? { ...before.metadata } : {};
    const old = meta.memoPolicy || null;
    if (policy) meta.memoPolicy = policy; else delete meta.memoPolicy;
    data.metadata = meta;
    out.memoPolicy = policy;
    if (old !== policy) {
      changes.push({ field: "Memo policy", from: old ? "custom" : "default", to: policy ? "updated" : "reset to default" });
    }
  }

  if (Object.keys(data).length) {
    await prisma.diagnostic.update({ where: { id: before.id }, data: data as any });
  }
  if (changes.length) {
    await writeAudit(prisma, {
      diagnosticId: before.id, entity: "CENTER", entityId: before.id, entityLabel: before.centerName,
      action: "UPDATE", reason: parsed.data.reason || null, user: c.user,
      changes,
    });
  }
  return NextResponse.json(out);
}
