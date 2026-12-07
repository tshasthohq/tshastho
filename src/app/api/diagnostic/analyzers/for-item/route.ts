import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { diagCtx } from "@/lib/diagnostic/api";
import { writeAudit } from "@/lib/diagnostic/audit";

const fmt = (v: string, factor: number) => {
  if (factor === 1) return v;
  const n = Number(String(v).replace(/,/g, ""));
  return Number.isFinite(n) ? String(Math.round(n * factor * 10000) / 10000) : v;
};

async function loadItem(c: any, itemId: string) {
  return prisma.diagnosticOrderItem.findFirst({ where: { id: itemId, order: { diagnosticId: c.diagnostic.id } }, select: { id: true, testCode: true, order: { select: { id: true, orderNo: true } } } });
}

export async function GET(req: Request) {
  const c: any = await diagCtx(false);
  if (c.error) return c.error;
  const itemId = new URL(req.url).searchParams.get("itemId") || "";
  const item = await loadItem(c, itemId);
  if (!item) return NextResponse.json({ message: "Paoa jayni" }, { status: 404 });
  const msgs = await prisma.diagnosticAnalyzerMessage.findMany({ where: { diagnosticId: c.diagnostic.id, sampleId: item.order.orderNo, status: { in: ["RECEIVED", "APPLIED"] } }, orderBy: { receivedAt: "desc" }, take: 20 });
  const maps = msgs.length ? await prisma.diagnosticAnalyzerMap.findMany({ where: { analyzerId: { in: [...new Set(msgs.map((m) => m.analyzerId))] }, isActive: true } }) : [];
  const seen = new Set<string>();
  const values: any[] = [];
  const used = new Set<string>();
  for (const m of msgs) {
    for (const r of (Array.isArray(m.results) ? (m.results as any[]) : [])) {
      const mp = maps.find((x) => x.analyzerId === m.analyzerId && x.instrumentCode === String(r.code).toUpperCase());
      if (!mp || (mp.testCode && mp.testCode !== item.testCode)) continue;
      const k = mp.rowName.trim().toLowerCase();
      if (seen.has(k)) continue;
      seen.add(k);
      values.push({ rowName: mp.rowName, value: fmt(String(r.value), Number(mp.factor)), code: r.code, receivedAt: m.receivedAt });
      used.add(m.id);
    }
  }
  return NextResponse.json({ success: true, values, messageIds: [...used] });
}

export async function POST(req: Request) {
  const c: any = await diagCtx(false);
  if (c.error) return c.error;
  const p = z.object({ itemId: z.string(), messageIds: z.array(z.string()).max(50) }).safeParse(await req.json().catch(() => ({})));
  if (!p.success) return NextResponse.json({ message: "Data thik nai" }, { status: 400 });
  const item = await loadItem(c, p.data.itemId);
  if (!item) return NextResponse.json({ message: "Paoa jayni" }, { status: 404 });
  const r = await prisma.diagnosticAnalyzerMessage.updateMany({ where: { id: { in: p.data.messageIds }, diagnosticId: c.diagnostic.id, status: "RECEIVED" }, data: { status: "APPLIED", orderId: item.order.id, appliedAt: new Date(), appliedBy: String(c.user?.id ?? "") } });
  if (r.count) await writeAudit(prisma, { diagnosticId: c.diagnostic.id, entity: "ANALYZER_APPLY", entityId: item.id, entityLabel: `${item.order.orderNo} ${item.testCode}`, action: "UPDATE", user: c.user, changes: [{ field: "analyzer values", from: "", to: `${r.count} message` }] } as any);
  return NextResponse.json({ success: true });
}
