import { NextResponse } from "next/server";
import { z } from "zod";
import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import { diagCtx } from "@/lib/diagnostic/api";
import { hrCtx } from "@/lib/diagnostic/hrAccess";
import { writeAudit } from "@/lib/diagnostic/audit";
import { qrTokenFor, dhakaDate } from "@/lib/diagnostic/hr";

export async function GET() {
  const c = await hrCtx();
  if (c.error) return c.error;
  const [branches, geos] = await Promise.all([
    prisma.diagnosticBranch.findMany({ where: { diagnosticId: c.diagnostic.id, ...(c.scopeBranch ? { id: c.scopeBranch } : {}) } }),
    prisma.diagnosticBranchGeo.findMany({ where: { diagnosticId: c.diagnostic.id, ...(c.scopeBranch ? { branchId: c.scopeBranch } : {}) } }),
  ]);
  const m = new Map(geos.map((g) => [g.branchId, g]));
  return NextResponse.json(
    branches.map((b: any) => {
      const g = m.get(b.id);
      return { ...b, geo: g ? { lat: g.lat, lng: g.lng, radiusM: g.radiusM, hasQr: !!g.qrSecret, qrToken: g.qrSecret && !c.scopeBranch ? qrTokenFor(g.qrSecret, dhakaDate()) : null } : null };
    })
  );
}

const Body = z.object({
  branchId: z.string().min(1),
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
  radiusM: z.coerce.number().int().min(20).max(2000).default(100),
  rotateQr: z.boolean().optional(),
});

export async function POST(req: Request) {
  const c = await diagCtx(true);
  if (c.error) return c.error;
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ message: "Invalid data" }, { status: 400 });
  const d = p.data;
  const br = await prisma.diagnosticBranch.findFirst({ where: { id: d.branchId, diagnosticId: c.diagnostic.id } });
  if (!br) return NextResponse.json({ message: "Branch pawa jayni" }, { status: 404 });
  const old = await prisma.diagnosticBranchGeo.findUnique({ where: { branchId: d.branchId } });
  const qrSecret = d.rotateQr || !old?.qrSecret ? crypto.randomBytes(16).toString("hex") : old.qrSecret;
  const row = await prisma.diagnosticBranchGeo.upsert({
    where: { branchId: d.branchId },
    create: { diagnosticId: c.diagnostic.id, branchId: d.branchId, lat: d.lat, lng: d.lng, radiusM: d.radiusM, qrSecret, updatedBy: c.user.id },
    update: { lat: d.lat, lng: d.lng, radiusM: d.radiusM, qrSecret, updatedBy: c.user.id },
  });
  await writeAudit(prisma, {
    diagnosticId: c.diagnostic.id, entity: "BRANCH_GEO", entityId: row.id,
    entityLabel: `${d.lat},${d.lng} r=${d.radiusM}m`, action: old ? "UPDATE" : "CREATE", user: c.user,
  } as any);
  return NextResponse.json({ ok: true, radiusM: row.radiusM });
}
