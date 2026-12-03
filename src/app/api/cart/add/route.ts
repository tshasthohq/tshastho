import { NextResponse } from "next/server";
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/auth/guards';
export async function POST(req: Request) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  try {
    const { medicineId, quantity, unitType } = await req.json();
    if (!medicineId || typeof medicineId !== "string") {
      return NextResponse.json({ message: "Medicine is required" }, { status: 400 });
    }

    const user = auth.user!;

    const existing = await prisma.cartItem.findFirst({
      where: { userId: user.id, medicineId, unitType: unitType || "piece" },
    });

    if (existing) {
      await prisma.cartItem.update({
        where: { id: existing.id },
        data: { quantity: existing.quantity + (quantity || 1) },
      });
    } else {
      await prisma.cartItem.create({
        data: {
          userId: user.id,
          medicineId,
          quantity: quantity || 1,
          unitType: unitType || "piece",
        },
      });
    }

    return NextResponse.json({ message: "Added to cart ✅" }, { status: 200 });
  } catch (error) {
    return NextResponse.json({ message: "Error", error: String(error) }, { status: 500 });
  }
}
