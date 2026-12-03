import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth/guards";
import { getDeliverySettings } from "@/lib/delivery";
import { getDeliveryFee, saveDeliveryFee, MAX_DELIVERY_FEE } from "@/lib/pricing";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireRole(["SUPER_ADMIN"]);
  if (auth.error) return auth.error;
  const settings = await getDeliverySettings();
  return NextResponse.json({ success: true, fee: await getDeliveryFee(), riderPayout: settings.riderPayout, max: MAX_DELIVERY_FEE });
}

export async function POST(req: Request) {
  const auth = await requireRole(["SUPER_ADMIN"]);
  if (auth.error) return auth.error;

  const b = await req.json().catch(() => ({}));
  const fee = Math.round(Number(b.fee) * 100) / 100;
  if (b.fee === "" || b.fee === null || b.fee === undefined || !Number.isFinite(fee) || fee < 0 || fee > MAX_DELIVERY_FEE) {
    return NextResponse.json({ message: `Fee must be between 0 and ${MAX_DELIVERY_FEE}` }, { status: 400 });
  }
  await saveDeliveryFee(fee);
  return NextResponse.json({ success: true, fee });
}
