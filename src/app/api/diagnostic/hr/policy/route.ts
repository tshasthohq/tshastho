import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { diagCtx } from "@/lib/diagnostic/api";
import { writeAudit } from "@/lib/diagnostic/audit";
import { DEFAULT_POLICY, resolvePolicy, dhakaDate } from "@/lib/diagnostic/hr";

export async function GET(req: Request) {
  const c = await diagCtx(true);
  if (c.error) return c.error;
  const u = new URL(req.url);
  const scope = u.searchParams.get("scope") || undefined;
  const scopeId = u.searchParams.get("scopeId") || undefined;
  const versions = await prisma.diagnosticHrPolicy.findMany({
    where: { diagnosticId: c.diagnostic.id, ...(scope ? { scope } : {}), ...(scopeId ? { scopeId } : {}) },
    orderBy: [{ effectiveFrom: "desc" }, { createdAt: "desc" }],
    take: 100,
  });
  const effective = await resolvePolicy(c.diagnostic.id, {
    date: dhakaDate(),
    branchId: scope === "BRANCH" ? scopeId : null,
    role: scope === "ROLE" ? scopeId : null,
    staffId: scope === "STAFF" ? scopeId : null,
  });
  return NextResponse.json({ defaults: DEFAULT_POLICY, effective, versions });
}

const Body = z.object({
  scope: z.enum(["COMPANY", "BRANCH", "ROLE", "STAFF"]),
  scopeId: z.string().min(1).optional().nullable(),
  effectiveFrom: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  config: z.record(z.string(), z.any()),
  note: z.string().max(300).optional(),
});

export async function POST(req: Request) {
  const c = await diagCtx(true);
  if (c.error) return c.error;
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ message: "Invalid data" }, { status: 400 });
  const d = p.data;
  if (d.scope !== "COMPANY" && !d.scopeId)
    return NextResponse.json({ message: "scopeId dorkar" }, { status: 400 });
  const row = await prisma.diagnosticHrPolicy.create({
    data: {
      diagnosticId: c.diagnostic.id,
      scope: d.scope,
      scopeId: d.scope === "COMPANY" ? null : d.scopeId!,
      effectiveFrom: d.effectiveFrom,
      config: d.config,
      note: d.note,
      createdBy: c.user.id,
    },
  });
  await writeAudit(prisma, {
    diagnosticId: c.diagnostic.id,
    entity: "HR_POLICY",
    entityId: row.id,
    entityLabel: `${d.scope}${d.scopeId ? ":" + d.scopeId : ""} from ${d.effectiveFrom}`,
    action: "CREATE",
    user: c.user,
    reason: d.note,
  } as any);
  return NextResponse.json(row);
}
