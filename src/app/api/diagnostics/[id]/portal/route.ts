import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { limitByIp } from "@/lib/blood-rate-limit";
import { portalLogin, shapeOrders, phoneKey } from "@/lib/diagnostic/portal";

const Body = z.object({ phone: z.string().min(10).max(20), code: z.string().min(1).max(40) });

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const lim = limitByIp(req, "diag-portal", 20, 60 * 60 * 1000);
  if (!lim.ok) return NextResponse.json({ message: "Onek beshi request. Kichukkhon por try korun." }, { status: 429 });
  const { id } = await params;
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ message: "Phone ar memo number din" }, { status: 400 });
  const r = await portalLogin(id, p.data.phone, p.data.code);
  if (!r) return NextResponse.json({ message: "Phone ba memo number mile ni" }, { status: 401 });
  const pend = await prisma.diagnosticOnlinePayment.findMany({
    where: { diagnosticId: id, orderId: { in: r.orders.map((o) => o.id) }, status: "PENDING" },
    select: { orderId: true, amount: true },
  });
  const pm = new Map<string, number>();
  for (const x of pend) pm.set(x.orderId, (pm.get(x.orderId) || 0) + Number(x.amount));
  const st = await prisma.diagnosticPaymentSetting.findUnique({ where: { diagnosticId: id } });
  const pay = st && st.isActive
    ? { bkashNo: st.bkashNo, bkashType: st.bkashType, nagadNo: st.nagadNo, nagadType: st.nagadType, instructions: st.instructions }
    : null;
  const rejRows = await prisma.diagnosticOnlinePayment.findMany({
    where: { diagnosticId: id, orderId: { in: r.orders.map((o) => o.id) }, status: "REJECTED" },
    orderBy: { verifiedAt: "desc" },
    select: { orderId: true, trxId: true, rejectReason: true },
    take: 50,
  });
  const rej = new Map<string, any>();
  for (const x of rejRows) if (!rej.has(x.orderId)) rej.set(x.orderId, { trxId: x.trxId, reason: x.rejectReason });
  const orders = shapeOrders(r.orders, pm).map((o: any) => ({ ...o, rejected: rej.get(o.id) || null }));
  const bk = await prisma.diagnosticBooking.findMany({
    where: { diagnosticId: id, phone: "0" + phoneKey(p.data.phone) },
    orderBy: { createdAt: "desc" },
    take: 20,
    select: { bookingNo: true, status: true, preferredDate: true, preferredSlot: true, total: true, cancelReason: true, homeCollection: true, items: true, createdAt: true },
  });
  const bookings = bk.map((b) => ({
    ...b,
    total: Number(b.total),
    items: Array.isArray(b.items) ? (b.items as any[]).map((i: any) => (typeof i === "string" ? i : i?.name || i?.testName || i?.title || "Test")) : [],
  }));
  return NextResponse.json({ name: r.patient.name, orders, bookings, pay });
}
