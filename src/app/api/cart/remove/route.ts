import { NextResponse } from "next/server";
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/auth/guards';
export async function POST(req: Request) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  try {
    const { cartItemId } = await req.json();
    // Without an id the filter below would match the whole cart.
    if (!cartItemId || typeof cartItemId !== "string") {
      return NextResponse.json({ message: "Item not found" }, { status: 400 });
    }
    const removed = await prisma.cartItem.deleteMany({ where: { id: cartItemId, userId: auth.user!.id } });
    if (!removed.count) return NextResponse.json({ message: "Item not found" }, { status: 404 });
    return NextResponse.json({ message: "Removed" }, { status: 200 });
  } catch (error) {
    return NextResponse.json({ message: "Error", error: String(error) }, { status: 500 });
  }
}
