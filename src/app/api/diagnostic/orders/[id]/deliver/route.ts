import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { diagCtx } from "@/lib/diagnostic/api";
import { writeAudit } from "@/lib/diagnostic/audit";
import { signOrder } from "@/lib/diagnostic/verify";

const n = (x: unknown) => Number(x ?? 0);
const isOwner = (c: any) => c.user.role === "DIAGNOSTIC_OWNER" || c.user.role === "SUPER_ADMIN";

function baseUrl(req: Request) {
  const h = req.headers;
  const host = h.get("x-forwarded-host") || h.get("host");
  const proto = h.get("x-forwarded-proto") || "https";
  return process.env.NEXT_PUBLIC_SITE_URL || `${proto}://${host}`;
}

async function info(c: any, id: string, req: Request) {
  const order = await prisma.diagnosticOrder.findFirst({
    where: { id, diagnosticId: c.diagnostic.id },
    include: { patient: true, items: { select: { status: true } } },
  });
  if (!order) return null;
  const ready = order.items.filter((i) => ["VERIFIED", "APPROVED"].includes(String(i.status))).length;
  const history = await prisma.diagnosticReportDelivery.findMany({
    where: { diagnosticId: c.diagnostic.id, orderId: id },
    orderBy: { createdAt: "desc" },
    take: 30,
  });
  const due = n(order.due);
  const locked = due > 0 && !history.some((h) => h.overrideDue);
  let link = "";
  try { link = `${baseUrl(req)}/r/${id}?pt=${encodeURIComponent(signOrder(id))}`; } catch {}
  return { order, ready, history, due, locked, link };
}

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const c = await diagCtx(false, "report.deliver");
  if (c.error) return c.error;
  const { id } = await params;
  const i = await info(c, id, req);
  if (!i) return NextResponse.json({ message: "Order not found" }, { status: 404 });
  return NextResponse.json({
    success: true,
    orderNo: i.order.orderNo,
    patientName: (i.order.patient as any)?.name ?? "",
    phone: (i.order.patient as any)?.phone ?? "",
    ready: i.ready, due: i.due, locked: i.locked, link: i.link,
    canOverride: isOwner(c),
    history: i.history.map((h) => ({
      id: h.id, channel: h.channel, sentTo: h.sentTo, overrideDue: h.overrideDue,
      overrideReason: h.overrideReason, note: h.note, createdAt: h.createdAt.toISOString(),
    })),
  });
}

const schema = z.object({
  channel: z.enum(["WHATSAPP", "SMS", "COPY", "PRINT", "HAND"]),
  sentTo: z.string().trim().max(40).optional(),
  note: z.string().trim().max(300).optional(),
  overrideDue: z.boolean().optional(),
  overrideReason: z.string().trim().max(300).optional(),
});

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const c = await diagCtx(false, "report.deliver");
  if (c.error) return c.error;
  const { id } = await params;
  const p = schema.safeParse(await req.json().catch(() => ({})));
  if (!p.success) return NextResponse.json({ message: "Choose a valid channel" }, { status: 400 });
  const d = p.data;
  const i = await info(c, id, req);
  if (!i) return NextResponse.json({ message: "Order not found" }, { status: 404 });
  if (i.ready === 0) return NextResponse.json({ message: "No verified report" }, { status: 400 });

  let override = false;
  if (i.locked) {
    if (!d.overrideDue) {
      return NextResponse.json({ locked: true, due: i.due, message: `৳${i.due} baki, report deya jabe na` }, { status: 402 });
    }
    if (!isOwner(c)) return NextResponse.json({ message: "Due thakle shudhu owner override korte pare" }, { status: 403 });
    if (!d.overrideReason || d.overrideReason.length < 3) {
      return NextResponse.json({ message: "Enter a reason for the override (min 3 characters)" }, { status: 400 });
    }
    override = true;
  }

  await prisma.$transaction(async (tx) => {
    const row = await tx.diagnosticReportDelivery.create({
      data: {
        diagnosticId: c.diagnostic.id, orderId: id, channel: d.channel, sentTo: d.sentTo || null,
        note: d.note || null, overrideDue: override, overrideReason: override ? d.overrideReason : null,
        createdBy: String((c.user as any).id ?? ""),
      },
    });
    await writeAudit(tx, {
      diagnosticId: c.diagnostic.id, entity: "REPORT_DELIVERY", entityId: row.id,
      entityLabel: `${i.order.orderNo} → ${d.channel}${d.sentTo ? " " + d.sentTo : ""}${override ? " (DUE OVERRIDE ৳" + i.due + ")" : ""}`,
      action: "CREATE", user: c.user, ...(override ? { reason: d.overrideReason } : {}),
    });
  });
  return NextResponse.json({ success: true, link: i.link }, { status: 201 });
}
