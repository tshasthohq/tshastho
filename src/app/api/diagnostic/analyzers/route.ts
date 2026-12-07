import crypto from "crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { diagCtx } from "@/lib/diagnostic/api";
import { writeAudit } from "@/lib/diagnostic/audit";
import { ANALYZER_CATALOG } from "@/lib/diagnostic/analyzer-catalog";

const sha = (s: string) => crypto.createHash("sha256").update(s).digest("hex");
const newKey = () => "azk_" + crypto.randomBytes(24).toString("hex");
const CAT = ["HEMATOLOGY", "BIOCHEMISTRY", "IMMUNOASSAY", "URINE", "COAGULATION", "BLOOD_GAS", "ELECTROLYTE", "OTHER"] as const;
const base = {
  name: z.string().trim().min(2).max(80), company: z.string().trim().min(1).max(80), model: z.string().trim().min(1).max(80),
  category: z.enum(CAT).default("OTHER"), protocol: z.enum(["ASTM", "HL7", "CSV"]).default("ASTM"), connection: z.enum(["BRIDGE", "FILE", "MANUAL"]).default("BRIDGE"),
  notes: z.string().trim().max(300).optional(),
};
const uid = (c: any) => String(c.user?.id ?? "");
const BC = z.object({ type: z.enum(["tcp-server", "tcp-client", "serial", "folder"]), port: z.coerce.number().int().min(1).max(65535).optional(), host: z.string().trim().max(100).optional(), path: z.string().trim().max(200).optional(), baudRate: z.coerce.number().int().optional(), parity: z.enum(["none", "even", "odd"]).optional() });

export async function GET() {
  const c: any = await diagCtx(true);
  if (c.error) return c.error;
  const did = c.diagnostic.id as string;
  const rows = await prisma.diagnosticAnalyzer.findMany({ where: { diagnosticId: did }, orderBy: { createdAt: "asc" }, include: { _count: { select: { maps: true } } } });
  const pend = await prisma.diagnosticAnalyzerMessage.groupBy({ by: ["analyzerId"], where: { diagnosticId: did, status: "RECEIVED" }, _count: { _all: true } });
  return NextResponse.json({
    success: true, catalog: ANALYZER_CATALOG,
    rows: rows.map((r) => ({ id: r.id, name: r.name, company: r.company, model: r.model, category: r.category, protocol: r.protocol, connection: r.connection, keyHint: r.keyHint, lastSeenAt: r.lastSeenAt, isActive: r.isActive, notes: r.notes, bridgeConfig: (r as any).bridgeConfig ?? null, mapCount: r._count.maps, pending: pend.find((x) => x.analyzerId === r.id)?._count._all || 0 })),
  });
}

export async function POST(req: Request) {
  const c: any = await diagCtx(true);
  if (c.error) return c.error;
  const p = z.object(base).safeParse(await req.json().catch(() => ({})));
  if (!p.success) return NextResponse.json({ message: p.error.issues[0]?.message || "Data thik nai" }, { status: 400 });
  const key = newKey();
  const row = await prisma.diagnosticAnalyzer.create({ data: { diagnosticId: c.diagnostic.id, ...p.data, notes: p.data.notes || null, keyHash: sha(key), keyHint: key.slice(-4), createdBy: uid(c) } });
  await writeAudit(prisma, { diagnosticId: c.diagnostic.id, entity: "ANALYZER", entityId: row.id, entityLabel: `${row.company} ${row.model}`, action: "CREATE", user: c.user, changes: [{ field: "analyzer", from: "", to: row.name }] } as any);
  return NextResponse.json({ success: true, id: row.id, key }, { status: 201 });
}

export async function PATCH(req: Request) {
  const c: any = await diagCtx(true);
  if (c.error) return c.error;
  const id = new URL(req.url).searchParams.get("id") || "";
  const old: any = await prisma.diagnosticAnalyzer.findFirst({ where: { id, diagnosticId: c.diagnostic.id } });
  if (!old) return NextResponse.json({ message: "Paoa jayni" }, { status: 404 });
  const p = z.object({ ...Object.fromEntries(Object.entries(base).map(([k, v]) => [k, (v as any).optional()])), isActive: z.boolean().optional(), regenerateKey: z.boolean().optional(), bridgeConfig: BC.optional() }).safeParse(await req.json().catch(() => ({})));
  if (!p.success) return NextResponse.json({ message: "Data thik nai" }, { status: 400 });
  const { regenerateKey, ...d }: any = p.data;
  const bc: any = d.bridgeConfig;
  if (bc && ((bc.type === "tcp-server" && !bc.port) || (bc.type === "tcp-client" && (!bc.host || !bc.port)) || ((bc.type === "serial" || bc.type === "folder") && !bc.path))) return NextResponse.json({ message: "Connection-er sob field den" }, { status: 400 });
  const data: any = { ...d, updatedBy: uid(c) };
  let key: string | undefined;
  if (regenerateKey) { key = newKey(); data.keyHash = sha(key); data.keyHint = key.slice(-4); }
  const changes: any[] = [];
  const sv = (v: any) => (v && typeof v === "object" ? JSON.stringify(v) : String(v ?? ""));
  for (const k of Object.keys(d)) if (sv(d[k]) !== sv(old[k])) changes.push({ field: k, from: sv(old[k]), to: sv(d[k]) });
  if (regenerateKey) changes.push({ field: "key", from: "****" + (old.keyHint || ""), to: "new key" });
  if (!changes.length) return NextResponse.json({ success: true });
  await prisma.diagnosticAnalyzer.update({ where: { id }, data });
  await writeAudit(prisma, { diagnosticId: c.diagnostic.id, entity: "ANALYZER", entityId: id, entityLabel: `${old.company} ${old.model}`, action: "UPDATE", user: c.user, changes } as any);
  return NextResponse.json({ success: true, key });
}
