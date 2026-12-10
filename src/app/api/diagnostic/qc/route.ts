import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { diagCtx } from "@/lib/diagnostic/api";
import { writeAudit } from "@/lib/diagnostic/audit";
import { evalQc } from "@/lib/diagnostic/westgard";

const num = z.coerce.number();
const body = z.discriminatedUnion("action", [
  z.object({ action: z.literal("control"), analyte: z.string().trim().min(1).max(60), level: z.string().trim().min(1).max(30).default("Normal"), lotNo: z.string().trim().max(40).optional(), unit: z.string().trim().max(20).optional(), mean: num, sd: num.positive("SD 0-er beshi hote hobe"), testId: z.string().optional() }),
  z.object({ action: z.literal("result"), controlId: z.string(), value: num, note: z.string().trim().max(200).optional() }),
]);
const uid = (c: any) => String(c.user?.id ?? "");

export async function GET() {
  const c: any = await diagCtx(false, ["lab.enter"]);
  if (c.error) return c.error;
  const rows = await prisma.diagnosticQcControl.findMany({ relationLoadStrategy: "join",
    where: { diagnosticId: c.diagnostic.id, isActive: true },
    orderBy: [{ analyte: "asc" }, { level: "asc" }],
    include: { results: { where: { voidedAt: null }, orderBy: { runAt: "desc" }, take: 40 } },
  });
  return NextResponse.json({
    success: true, isOwner: !c.staff,
    rows: rows.map((r) => ({
      id: r.id, analyte: r.analyte, level: r.level, lotNo: r.lotNo, unit: r.unit, mean: Number(r.mean), sd: Number(r.sd),
      results: r.results.map((x) => ({ id: x.id, runAt: x.runAt, value: Number(x.value), z: Number(x.zScore), flag: x.flag, rule: x.rule, note: x.note })).reverse(),
    })),
  });
}

export async function POST(req: Request) {
  const c: any = await diagCtx(false, ["lab.enter"]);
  if (c.error) return c.error;
  const did = c.diagnostic.id as string;
  const p = body.safeParse(await req.json().catch(() => ({})));
  if (!p.success) return NextResponse.json({ message: p.error.issues[0]?.message || "Invalid data" }, { status: 400 });
  const d = p.data;
  if (d.action === "control") {
    if (c.staff) return NextResponse.json({ message: "Shudhu owner control banate pare" }, { status: 403 });
    const row = await prisma.diagnosticQcControl.create({ data: { diagnosticId: did, analyte: d.analyte, level: d.level, lotNo: d.lotNo || null, unit: d.unit || null, mean: d.mean, sd: d.sd, testId: d.testId || null, createdBy: uid(c) } });
    await writeAudit(prisma, { diagnosticId: did, entity: "QC_CONTROL", entityId: row.id, entityLabel: `${d.analyte} ${d.level}`, action: "CREATE", user: c.user } as any);
    return NextResponse.json({ success: true, row }, { status: 201 });
  }
  const ctl = await prisma.diagnosticQcControl.findFirst({ where: { id: d.controlId, diagnosticId: did, isActive: true } });
  if (!ctl) return NextResponse.json({ message: "Control not found" }, { status: 404 });
  const prev = await prisma.diagnosticQcResult.findMany({ where: { controlId: ctl.id, voidedAt: null }, orderBy: { runAt: "desc" }, take: 10, select: { zScore: true } });
  const ev = evalQc(d.value, Number(ctl.mean), Number(ctl.sd), prev.map((x) => Number(x.zScore)));
  const row = await prisma.diagnosticQcResult.create({ data: { diagnosticId: did, controlId: ctl.id, value: d.value, zScore: Math.round(ev.z * 1000) / 1000, flag: ev.flag, rule: ev.rule, note: d.note || null, enteredBy: uid(c) } });
  await writeAudit(prisma, { diagnosticId: did, entity: "QC_RESULT", entityId: row.id, entityLabel: `${ctl.analyte} ${ctl.level}`, action: "CREATE", user: c.user, changes: [{ field: "value", from: "", to: String(d.value) }, { field: "flag", from: "", to: ev.flag + (ev.rule ? " " + ev.rule : "") }] } as any);
  return NextResponse.json({ success: true, flag: ev.flag, rule: ev.rule, z: ev.z }, { status: 201 });
}

export async function PATCH(req: Request) {
  const c: any = await diagCtx(true);
  if (c.error) return c.error;
  const id = new URL(req.url).searchParams.get("id") || "";
  const old = await prisma.diagnosticQcControl.findFirst({ where: { id, diagnosticId: c.diagnostic.id } });
  if (!old) return NextResponse.json({ message: "Not found" }, { status: 404 });
  const p = z.object({ mean: num.optional(), sd: num.positive().optional(), lotNo: z.string().max(40).optional(), unit: z.string().max(20).optional(), isActive: z.boolean().optional() }).safeParse(await req.json().catch(() => ({})));
  if (!p.success) return NextResponse.json({ message: "Invalid data" }, { status: 400 });
  const d: any = p.data, changes: any[] = [];
  for (const k of ["mean", "sd", "lotNo", "unit", "isActive"]) {
    const was: any = (old as any)[k];
    if (d[k] !== undefined && String(d[k]) !== String(was ?? "")) changes.push({ field: k, from: String(was ?? ""), to: String(d[k]) });
  }
  if (!changes.length) return NextResponse.json({ success: true });
  await prisma.diagnosticQcControl.update({ where: { id }, data: { ...d, updatedBy: uid(c) } });
  await writeAudit(prisma, { diagnosticId: c.diagnostic.id, entity: "QC_CONTROL", entityId: id, entityLabel: `${old.analyte} ${old.level}`, action: "UPDATE", user: c.user, changes } as any);
  return NextResponse.json({ success: true });
}

export async function DELETE(req: Request) {
  const c: any = await diagCtx(true);
  if (c.error) return c.error;
  const sp = new URL(req.url).searchParams;
  const id = sp.get("result") || "", reason = (sp.get("reason") || "").trim();
  if (reason.length < 3) return NextResponse.json({ message: "Enter a reason" }, { status: 400 });
  const r = await prisma.diagnosticQcResult.findFirst({ where: { id, diagnosticId: c.diagnostic.id, voidedAt: null } });
  if (!r) return NextResponse.json({ message: "Not found" }, { status: 404 });
  await prisma.diagnosticQcResult.update({ where: { id }, data: { voidedAt: new Date(), voidReason: reason } });
  await writeAudit(prisma, { diagnosticId: c.diagnostic.id, entity: "QC_RESULT", entityId: id, entityLabel: "QC result", action: "DELETE", user: c.user, changes: [{ field: "reason", from: "", to: reason }] } as any);
  return NextResponse.json({ success: true });
}
