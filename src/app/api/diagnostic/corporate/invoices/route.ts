import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { diagCtx } from "@/lib/diagnostic/api";
import { writeAudit } from "@/lib/diagnostic/audit";

const r2 = (x: number) => Math.round(x * 100) / 100;
const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date thik nai");
const createSchema = z.object({ corporateId: z.string(), from: day, to: day, vatPercent: z.coerce.number().min(0).max(100).default(0), sellerBin: z.string().trim().max(40).optional(), note: z.string().trim().max(200).optional() });

export async function GET(req: Request) {
  const c: any = await diagCtx(true);
  if (c.error) return c.error;
  const did = c.diagnostic.id as string;
  const sp = new URL(req.url).searchParams;
  const id = sp.get("id");
  if (id) {
    const inv = await prisma.diagnosticCorporateInvoice.findFirst({ where: { id, diagnosticId: did }, include: { corporate: true, payments: { orderBy: { createdAt: "asc" } } } });
    if (!inv) return NextResponse.json({ message: "Invoice paoa jayni" }, { status: 404 });
    const orders = await prisma.diagnosticOrder.findMany({
      where: { id: { in: inv.orderIds }, diagnosticId: did }, orderBy: { createdAt: "asc" },
      select: { id: true, orderNo: true, createdAt: true, total: true, paid: true, due: true, status: true, patient: { select: { name: true, patientNo: true } }, items: { select: { testName: true } } },
    });
    const dg: any = c.diagnostic;
    return NextResponse.json({
      success: true,
      center: { name: dg?.name, address: dg?.address, phone: dg?.phone },
      invoice: {
        id: inv.id, invoiceNo: inv.invoiceNo, status: inv.status, periodFrom: inv.periodFrom, periodTo: inv.periodTo, dueDate: inv.dueDate, createdAt: inv.createdAt,
        subtotal: Number(inv.subtotal), vatPercent: Number(inv.vatPercent), vatAmount: Number(inv.vatAmount), total: Number(inv.total), paid: Number(inv.paid),
        sellerBin: inv.sellerBin, note: inv.note, voidReason: inv.voidReason,
        corporate: { name: inv.corporate.name, address: inv.corporate.address, binNo: inv.corporate.binNo, contactName: inv.corporate.contactName, phone: inv.corporate.phone },
        payments: inv.payments.map((p) => ({ id: p.id, amount: Number(p.amount), method: p.method, reference: p.reference, createdAt: p.createdAt })),
      },
      orders: orders.map((o) => ({ id: o.id, orderNo: o.orderNo, createdAt: o.createdAt, total: Number(o.total), due: Number(o.due), status: o.status, patient: o.patient?.name, tests: o.items.map((i) => i.testName).join(", ") })),
    });
  }
  const corporateId = sp.get("corporateId");
  const rows = await prisma.diagnosticCorporateInvoice.findMany({
    where: { diagnosticId: did, ...(corporateId ? { corporateId } : {}) }, orderBy: { createdAt: "desc" }, take: 100,
    select: { id: true, invoiceNo: true, status: true, total: true, paid: true, dueDate: true, createdAt: true, corporate: { select: { name: true } } },
  });
  return NextResponse.json({ success: true, rows: rows.map((r) => ({ id: r.id, invoiceNo: r.invoiceNo, status: r.status, total: Number(r.total), paid: Number(r.paid), dueDate: r.dueDate, createdAt: r.createdAt, corporate: r.corporate.name })) });
}

export async function POST(req: Request) {
  const c: any = await diagCtx(true);
  if (c.error) return c.error;
  const did = c.diagnostic.id as string;
  const p = createSchema.safeParse(await req.json().catch(() => ({})));
  if (!p.success) return NextResponse.json({ message: p.error.issues[0]?.message || "Data thik nai" }, { status: 400 });
  const d = p.data;
  const start = new Date(d.from + "T00:00:00+06:00"), end = new Date(d.to + "T23:59:59.999+06:00");
  try {
    const out = await prisma.$transaction(async (tx) => {
      const corp = await tx.diagnosticCorporate.findFirst({ where: { id: d.corporateId, diagnosticId: did } });
      if (!corp) throw new Error("NO_CORP");
      const open = await tx.diagnosticCorporateInvoice.findMany({ where: { diagnosticId: did, status: { in: ["OPEN", "PARTIAL"] } }, select: { orderIds: true } });
      const used = new Set(open.flatMap((x) => x.orderIds));
      const orders = await tx.diagnosticOrder.findMany({ where: { diagnosticId: did, corporateId: d.corporateId, status: { not: "CANCELLED" }, due: { gt: 0 }, createdAt: { gte: start, lte: end } }, select: { id: true, due: true } });
      const sel = orders.filter((o) => !used.has(o.id));
      if (!sel.length) throw new Error("EMPTY");
      const subtotal = r2(sel.reduce((s, o) => s + Number(o.due), 0));
      const vatAmount = r2((subtotal * d.vatPercent) / 100);
      const total = r2(subtotal + vatAmount);
      const year = new Date(Date.now() + 6 * 3600 * 1000).getUTCFullYear();
      const n = (await tx.diagnosticCounter.upsert({ where: { diagnosticId_key: { diagnosticId: did, key: `CINV-${year}` } }, create: { diagnosticId: did, key: `CINV-${year}`, value: 1 }, update: { value: { increment: 1 } } })).value;
      const invoiceNo = `INV-${year}-${String(n).padStart(4, "0")}`;
      const inv = await tx.diagnosticCorporateInvoice.create({
        data: { diagnosticId: did, corporateId: corp.id, invoiceNo, periodFrom: start, periodTo: end, subtotal, vatPercent: d.vatPercent, vatAmount, total, sellerBin: d.sellerBin || null, note: d.note || null, dueDate: new Date(Date.now() + corp.termDays * 86400000), orderIds: sel.map((o) => o.id), createdBy: String(c.user?.id ?? "") },
      });
      await writeAudit(tx, { diagnosticId: did, entity: "CORP_INVOICE", entityId: inv.id, entityLabel: invoiceNo, action: "CREATE", user: c.user, changes: [{ field: "total", from: "", to: String(total) }, { field: "orders", from: "", to: String(sel.length) }] } as any);
      return inv;
    });
    return NextResponse.json({ success: true, id: out.id, invoiceNo: out.invoiceNo }, { status: 201 });
  } catch (e: any) {
    const map: Record<string, string> = { NO_CORP: "Corporate paoa jayni", EMPTY: "Ei period-e invoice-er moto baki corporate order nai" };
    if (map[e?.message]) return NextResponse.json({ message: map[e.message] }, { status: 400 });
    console.error("Corp invoice error:", e);
    return NextResponse.json({ message: "Invoice hoyni" }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  const c: any = await diagCtx(true);
  if (c.error) return c.error;
  const id = new URL(req.url).searchParams.get("id") || "";
  const reason = String((await req.json().catch(() => ({}))).reason || "").trim();
  if (reason.length < 3) return NextResponse.json({ message: "Karon likhun" }, { status: 400 });
  const inv = await prisma.diagnosticCorporateInvoice.findFirst({ where: { id, diagnosticId: c.diagnostic.id } });
  if (!inv) return NextResponse.json({ message: "Paoa jayni" }, { status: 404 });
  if (inv.status === "VOID") return NextResponse.json({ message: "Age-i void" }, { status: 400 });
  if (Number(inv.paid) > 0) return NextResponse.json({ message: "Payment hoye geche, void kora jabe na" }, { status: 400 });
  await prisma.diagnosticCorporateInvoice.update({ where: { id }, data: { status: "VOID", voidedAt: new Date(), voidReason: reason } });
  await writeAudit(prisma, { diagnosticId: c.diagnostic.id, entity: "CORP_INVOICE", entityId: id, entityLabel: inv.invoiceNo, action: "DELETE", user: c.user, changes: [{ field: "reason", from: "", to: reason }] } as any);
  return NextResponse.json({ success: true });
}
