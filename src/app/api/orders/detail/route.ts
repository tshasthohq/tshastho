import { NextResponse } from "next/server";
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/auth/guards';
import { withoutPrivateFields, PUBLIC_PHARMACY_SELECT } from "@/lib/private-fields";
import { canManagePharmacyOrder } from "@/lib/order-access";
export async function POST(req: Request) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  try {
    const { orderId } = await req.json();
    if (!orderId || typeof orderId !== "string") {
      return NextResponse.json({ message: "Order not found" }, { status: 404 });
    }

    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: {
        pharmacy: { select: PUBLIC_PHARMACY_SELECT },
        patient: { select: { name: true, phone: true, email: true } },
        items: true,
      },
    });

    if (!order || !(await canManagePharmacyOrder(auth.user, order.pharmacyId))) {
      return NextResponse.json({ message: "Order not found" }, { status: 404 });
    }

    return NextResponse.json({ order: withoutPrivateFields(order) }, { status: 200 });
  } catch (error) {
    return NextResponse.json({ message: "Error", error: String(error) }, { status: 500 });
  }
}
