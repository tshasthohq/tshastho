import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { diagCtx } from "@/lib/diagnostic/api";
import { writeAudit } from "@/lib/diagnostic/audit";

export async function GET(req: Request) {
  const c: any = await diagCtx(true);
  if (c.error) return c.error;
  const did = c.diagnostic.id as string;
  const status = new URL(req.url).searchParams.get("status") || "RECEIVED";
  const msgs = await prisma.diagnosticAnalyzerMessage.findMany({ relationLoadStrategy: "join",
    where: { diagnosticId: did, ...(status === "ALL" ? {} : { status }) }, orderBy: { receivedAt: "desc" }, take: 100,
    include: { analyzer: { select: { name: true, id: true } } },
  });
  const sids = [...new Set(msgs.map((m) => m.sampleId).filter(Boolean))] as string[];
  const orders = sids.length ? await prisma.diagnosticOrder.findMany({ where: { diagnosticId: did, orderNo: { in: sids } }, select: { id: true, orderNo: true, patient: { select: { name: true } } } }) : [];
  const aIds = [...new Set(msgs.map((m) => m.analyzerId))];
  const maps = aIds.length ? await prisma.diagnosticAnalyzerMap.findMany({ where: { analyzerId: { in: aIds }, isActive: true } }) : [];
  return NextResponse.json({
    success: true,
    rows: msgs.map((m) => {
      const o = orders.find((x) => x.orderNo === m.sampleId);
      const res: any[] = Array.isArray(m.results) ? (m.results as any[]) : [];
      return {
        id: m.id, analyzer: m.analyzer.name, sampleId: m.sampleId, status: m.status, error: m.error, receivedAt: m.receivedAt,
        order: o ? { id: o.id, orderNo: o.orderNo, patient: o.patient?.name } : null,
        results: res.map((r) => {
          const mp = maps.find((x) => x.analyzerId === m.analyzerId && x.instrumentCode === String(r.code).toUpperCase());
          return { code: r.code, value: r.value, unit: r.unit, flag: r.flag, rowName: mp?.rowName || null, factor: mp ? Number(mp.factor) : null };
        }),
      };
    }),
  });
}

export async function PATCH(req: Request) {
  const c: any = await diagCtx(true);
  if (c.error) return c.error;
  const id = new URL(req.url).searchParams.get("id") || "";
  const p = z.object({ action: z.enum(["IGNORE", "RESTORE"]) }).safeParse(await req.json().catch(() => ({})));
  if (!p.success) return NextResponse.json({ message: "Invalid action" }, { status: 400 });
  const m = await prisma.diagnosticAnalyzerMessage.findFirst({ where: { id, diagnosticId: c.diagnostic.id } });
  if (!m) return NextResponse.json({ message: "Not found" }, { status: 404 });
  if (m.status === "APPLIED") return NextResponse.json({ message: "An applied result cannot be changed" }, { status: 400 });
  const to = p.data.action === "IGNORE" ? "IGNORED" : "RECEIVED";
  await prisma.diagnosticAnalyzerMessage.update({ where: { id }, data: { status: to } });
  await writeAudit(prisma, { diagnosticId: c.diagnostic.id, entity: "ANALYZER_MSG", entityId: id, entityLabel: m.sampleId || "", action: "UPDATE", user: c.user, changes: [{ field: "status", from: m.status, to }] } as any);
  return NextResponse.json({ success: true });
}
