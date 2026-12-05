import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { diagCtx } from "@/lib/diagnostic/api";
import { writeAudit } from "@/lib/diagnostic/audit";

const num = z.coerce.number();
const schema = z.object({
  name: z.string().trim().min(2).max(100),
  kind: z.enum(["CORPORATE", "INSURANCE"]).default("CORPORATE"),
  contactName: z.string().trim().max(80).optional(),
  phone: z.string().trim().max(30).optional(),
  email: z.string().trim().max(80).optional(),
  address: z.string().trim().max(200).optional(),
  binNo: z.string().trim().max(40).optional(),
  discountPercent: num.min(0).max(100).default(0),
  creditLimit: num.min(0).nullable().optional(),
  termDays: z.coerce.number().int().min(0).max(365).default(30),
  isActive: z.boolean().optional(),
});
const r2 = (x: number) => Math.round(x * 100) / 100;
const uid = (c: any) => String(c.user?.id ?? "");

export async function GET(req: Request) {
  const c: any = await diagCtx(false, ["orders.create", "orders.view"]);
  if (c.error) return c.error;
  const did = c.diagnostic.id as string;
  const all = new URL(req.url).searchParams.get("all") === "1" && !c.staff;
  const corps = await prisma.diagnosticCorporate.findMany({ where: { diagnosticId: did, ...(all ? {} : { isActive: true }) }, orderBy: { name: "asc" } });
  const ids = corps.map((x) => x.id);
  const orders = ids.length
    ? await prisma.diagnosticOrder.findMany({ where: { diagnosticId: did, corporateId: { in: ids }, status: { not: "CANCELLED" }, due: { gt: 0 } }, select: { id: true, corporateId: true, due: true } })
    : [];
  const open = await prisma.diagnosticCorporateInvoice.findMany({ where: { diagnosticId: did, status: { in: ["OPEN", "PARTIAL"] } }, select: { corporateId: true, orderIds: true, total: true, paid: true } });
  const billed = new Set(open.flatMap((x) => x.orderIds));
  const rows = corps.map((x) => ({
    id: x.id, name: x.name, kind: x.kind, contactName: x.contactName, phone: x.phone, email: x.email, address: x.address, binNo: x.binNo,
    discountPercent: Number(x.discountPercent), creditLimit: x.creditLimit == null ? null : Number(x.creditLimit), termDays: x.termDays, isActive: x.isActive,
    unbilled: c.staff ? 0 : r2(orders.filter((o) => o.corporateId === x.id && !billed.has(o.id)).reduce((s, o) => s + Number(o.due), 0)),
    invoiced: c.staff ? 0 : r2(open.filter((i) => i.corporateId === x.id).reduce((s, i) => s + Number(i.total) - Number(i.paid), 0)),
  }));
  return NextResponse.json({ success: true, rows });
}

export async function POST(req: Request) {
  const c: any = await diagCtx(true);
  if (c.error) return c.error;
  const p = schema.safeParse(await req.json().catch(() => ({})));
  if (!p.success) return NextResponse.json({ message: p.error.issues[0]?.message || "Data thik nai" }, { status: 400 });
  const d: any = p.data;
  const row = await prisma.diagnosticCorporate.create({ data: { diagnosticId: c.diagnostic.id, ...d, createdBy: uid(c) } });
  await writeAudit(prisma, { diagnosticId: c.diagnostic.id, entity: "CORPORATE", entityId: row.id, entityLabel: d.name, action: "CREATE", user: c.user } as any);
  return NextResponse.json({ success: true, row }, { status: 201 });
}

export async function PATCH(req: Request) {
  const c: any = await diagCtx(true);
  if (c.error) return c.error;
  const id = new URL(req.url).searchParams.get("id") || "";
  const old: any = await prisma.diagnosticCorporate.findFirst({ where: { id, diagnosticId: c.diagnostic.id } });
  if (!old) return NextResponse.json({ message: "Paoa jayni" }, { status: 404 });
  const p = schema.partial().safeParse(await req.json().catch(() => ({})));
  if (!p.success) return NextResponse.json({ message: p.error.issues[0]?.message || "Data thik nai" }, { status: 400 });
  const d: any = p.data, changes: any[] = [];
  for (const k of Object.keys(d)) if (String(d[k] ?? "") !== String(old[k] ?? "")) changes.push({ field: k, from: String(old[k] ?? ""), to: String(d[k] ?? "") });
  if (!changes.length) return NextResponse.json({ success: true });
  await prisma.diagnosticCorporate.update({ where: { id }, data: { ...d, updatedBy: uid(c) } });
  await writeAudit(prisma, { diagnosticId: c.diagnostic.id, entity: "CORPORATE", entityId: id, entityLabel: old.name, action: "UPDATE", user: c.user, changes } as any);
  return NextResponse.json({ success: true });
}
