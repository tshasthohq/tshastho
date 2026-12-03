import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth/guards";
import { getDeliveryFee } from "@/lib/pricing";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireAuth();
  if (auth.error) return auth.error;
  return NextResponse.json({ success: true, fee: await getDeliveryFee() });
}
