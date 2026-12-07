import crypto from "crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { diagCtx } from "@/lib/diagnostic/api";
import { writeAudit } from "@/lib/diagnostic/audit";

export async function GET() {
  const c: any = await diagCtx(true);
  if (c.error) return c.error;
  const rows = await prisma.diagnosticReferrer.findMany({
    where: { diagnosticId: c.diagnostic.id, isActive: true }, orderBy: { name: "asc" },
    select: { id: true, name: true, type: true, phone: true, specialty: true, portalToken: true },
  });
  return NextResponse.json({ success: true, rows });
}

export async function POST(req: Request) {
  const c: any = await diagCtx(true);
  if (c.error) return c.error;
  const p = z.object({ referrerId: z.string(), action: z.enum(["generate", "revoke"]) }).safeParse(await req.json().catch(() => ({})));
  if (!p.success) return NextResponse.json({ message: "Data thik nai" }, { status: 400 });
  const ref = await prisma.diagnosticReferrer.findFirst({ where: { id: p.data.referrerId, diagnosticId: c.diagnostic.id } });
  if (!ref) return NextResponse.json({ message: "Referrer paoa jayni" }, { status: 404 });
  const token = p.data.action === "generate" ? crypto.randomBytes(18).toString("base64url") : null;
  await prisma.diagnosticReferrer.update({ where: { id: ref.id }, data: { portalToken: token } });
  await writeAudit(prisma, {
    diagnosticId: c.diagnostic.id, entity: "REFERRER", entityId: ref.id, entityLabel: ref.name, action: "UPDATE", user: c.user,
    changes: [{ field: "portalLink", from: ref.portalToken ? "active" : "none", to: token ? "new link" : "revoked" }],
  } as any);
  return NextResponse.json({ success: true, token });
}
