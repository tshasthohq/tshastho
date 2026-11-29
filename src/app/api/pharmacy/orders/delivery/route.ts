import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth/guards";
import { getPharmacyId } from "@/lib/pharmacy-scope";
import { ACTIVE_STATUSES, createDeliveryJob, getDeliverySettings } from "@/lib/delivery";

export const dynamic = "force-dynamic";
const db: any = prisma;

async function myPharmacyId(me: any) {
  if (me.role === "SUPER_ADMIN") return null;
  return getPharmacyId(me.id, me.parentPharmacyId);
}

export async function GET(req: Request) {
  const auth = await requireRole(["PHARMACY_OWNER", "PHARMACY_STAFF", "SUPER_ADMIN"]);
  if (auth.error) return auth.error;
  const me: any = auth.user;

  const ids = (new URL(req.url).searchParams.get("ids") || "")
    .split(",").map((s) => s.trim()).filter(Boolean).slice(0, 100);
  const settings = await getDeliverySettings();
  if (ids.length === 0) return NextResponse.json({ success: true, enabled: settings.enabled, jobs: {} });

  const pid = await myPharmacyId(me);
  const where: any = { orderId: { in: ids } };
  if (pid) where.pharmacyId = pid;

  const rows = await db.deliveryJob.findMany({
    where,
    select: {
      orderId: true, jobNumber: true, mode: true, status: true, failureReason: true,
      rider: { select: { name: true, phone: true } },
    },
  });
  const jobs: Record<string, any> = {};
  for (const r of rows) if (r.mode === "TSHASTHO") jobs[r.orderId] = r;
  return NextResponse.json({ success: true, enabled: settings.enabled, jobs });
}

export async function POST(req: Request) {
  const auth = await requireRole(["PHARMACY_OWNER", "PHARMACY_STAFF"]);
  if (auth.error) return auth.error;
  const me: any = auth.user;

  try {
    const body = await req.json().catch(() => ({}));
    const orderId = String(body.orderId || "");
    if (!orderId || body.mode !== "TSHASTHO") {
      return NextResponse.json({ message: "Invalid request" }, { status: 400 });
    }

    const pid = await myPharmacyId(me);
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      select: { id: true, pharmacyId: true, status: true },
    });
    if (!pid || !order || order.pharmacyId !== pid) {
      return NextResponse.json({ message: "Order not found" }, { status: 404 });
    }
    if (!["ACCEPTED", "CONFIRMED", "PROCESSING"].includes(String(order.status).toUpperCase())) {
      return NextResponse.json({ message: "Accept the order before sending it for delivery" }, { status: 400 });
    }

    const settings = await getDeliverySettings();
    if (!settings.enabled) {
      return NextResponse.json({ message: "Tshastho delivery is not available right now" }, { status: 400 });
    }

    const existing = await db.deliveryJob.findUnique({ where: { orderId } });
    if (existing) {
      if (ACTIVE_STATUSES.includes(existing.status)) {
        return NextResponse.json({ message: "This order is already with Tshastho delivery" }, { status: 400 });
      }
      return NextResponse.json(
        { message: "The earlier Tshastho delivery for this order did not finish. Please deliver it yourself." },
        { status: 400 }
      );
    }

    const job = await createDeliveryJob(orderId, "TSHASTHO", me.id);
    return NextResponse.json({ success: true, job: { id: job.id, jobNumber: job.jobNumber, status: job.status } });
  } catch (e: any) {
    console.error("[PHARMACY_DELIVERY]", e);
    return NextResponse.json({ message: e?.message || "Could not request delivery" }, { status: 400 });
  }
}
