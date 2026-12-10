import { prisma } from "@/lib/prisma";
import { signOrder } from "@/lib/diagnostic/verify";

const n = (v: any) => Number(v || 0);
export const phoneKey = (p: any) => String(p || "").replace(/\D/g, "").slice(-10);

// Patient login = phone + one of their own memo (order) numbers.
export async function portalLogin(diagnosticId: string, phone: string, code: string) {
  const key = phoneKey(phone);
  const cd = String(code || "").trim().toLowerCase();
  if (key.length < 10 || !cd) return null;
  const pts = await prisma.diagnosticPatient.findMany({
    where: { diagnosticId, phone: { contains: key } },
    select: { id: true, name: true, phone: true },
    take: 20,
  });
  const mine = pts.filter((p) => phoneKey(p.phone) === key);
  if (!mine.length) return null;
  const orders = await prisma.diagnosticOrder.findMany({ relationLoadStrategy: "join",
    where: { diagnosticId, patientId: { in: mine.map((p) => p.id) }, status: { not: "CANCELLED" } },
    orderBy: { createdAt: "desc" },
    take: 30,
    include: { items: { select: { id: true, testName: true, status: true } } },
  });
  if (!orders.some((o) => String(o.orderNo).toLowerCase() === cd)) return null;
  return { patient: mine[0], orders };
}

export function shapeOrders(orders: any[], pending: Map<string, number>) {
  return orders.map((o) => {
    const ready = o.items.some((i: any) => i.status === "VERIFIED" || i.status === "APPROVED");
    let link: string | null = null;
    if (ready) {
      try { link = `/r/${o.id}?pt=${encodeURIComponent(signOrder(o.id))}`; } catch {}
    }
    return {
      id: o.id, orderNo: o.orderNo, createdAt: o.createdAt, status: o.status, payStatus: o.payStatus,
      total: n(o.total), paid: n(o.paid), due: n(o.due), pendingOnline: pending.get(o.id) || 0,
      tests: o.items.map((i: any) => i.testName), reportLink: link,
    };
  });
}
