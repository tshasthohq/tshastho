import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth/guards";
import { getPharmacyId } from "@/lib/pharmacy-scope";

export async function POST(req: Request) {
  const auth = await requireRole(['PHARMACY_OWNER', 'PHARMACY_STAFF', 'SUPER_ADMIN']);
  if (auth.error) return auth.error;

  try {
    const { orderId, status, reason } = await req.json();
    if (!orderId || !status) return NextResponse.json({ message: "Missing fields" }, { status: 400 });

    const me: any = auth.user;
    if (!/^[A-Z_]{2,30}$/.test(String(status).toUpperCase())) {
      return NextResponse.json({ message: "Invalid status" }, { status: 400 });
    }
    if (me.role !== "SUPER_ADMIN") {
      const myPharmacyId = await getPharmacyId(me.id, me.parentPharmacyId);
      const target = await prisma.order.findUnique({ where: { id: orderId }, select: { pharmacyId: true } });
      if (!myPharmacyId || !target || target.pharmacyId !== myPharmacyId) {
        return NextResponse.json({ message: "Order not found" }, { status: 404 });
      }
    }

    if (["OUT_FOR_DELIVERY", "DELIVERED"].includes(String(status).toUpperCase())) {
      const job = await (prisma as any).deliveryJob.findUnique({ where: { orderId }, select: { mode: true, status: true } });
      if (job && job.mode === "TSHASTHO" && ["PENDING", "ASSIGNED", "PICKED_UP", "ON_THE_WAY"].includes(job.status)) {
        return NextResponse.json({ message: "This order is handled by Tshastho delivery" }, { status: 400 });
      }
    }

    const order = await prisma.order.update({
      where: { id: orderId },
      data: { 
        status,
        notes: reason ? `Rejected: ${reason}` : undefined
      }
    });

    try {
        const st = String(status).toUpperCase();
        const map: Record<string, { title: string; msg: string; type: string }> = {
          CONFIRMED: { title: "Order Confirmed", msg: "Your order has been confirmed by the pharmacy.", type: "confirmed" },
          ACCEPTED: { title: "Order Accepted", msg: "Your order has been accepted by the pharmacy.", type: "accepted" },
          PROCESSING: { title: "Order Processing", msg: "Your order is being prepared.", type: "pending" },
          OUT_FOR_DELIVERY: { title: "Out for Delivery", msg: "Your order is on the way.", type: "out_for_delivery" },
          DELIVERED: { title: "Order Delivered", msg: "Your order has been delivered. Thank you!", type: "delivered" },
          COMPLETED: { title: "Order Completed", msg: "Your order is complete.", type: "completed" },
          REJECTED: { title: "Order Rejected", msg: `Your order was rejected.${reason ? " Reason: " + reason : ""}`, type: "rejected" },
          CANCELLED: { title: "Order Cancelled", msg: `Your order was cancelled.${reason ? " Reason: " + reason : ""}`, type: "rejected" },
        };
        const n = map[st];
        if (n && order.patientId) {
          await prisma.notification.create({ data: {
            userId: order.patientId,
            title: n.title,
            message: `${order.orderNumber}: ${n.msg}`,
            type: n.type,
            link: "/dashboard/orders",
          } });
        }
      } catch (e) { console.error("[ORDER_STATUS_NOTIFY]", e); }

      return NextResponse.json({ success: true, order });
  } catch (error) {
    return NextResponse.json({ message: "Failed to update" }, { status: 500 });
  }
}
