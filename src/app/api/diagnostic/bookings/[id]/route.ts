import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { diagCtx } from "@/lib/diagnostic/api";

async function load(c: any, id: string) {
  const b = await prisma.diagnosticBooking.findFirst({ where: { id, diagnosticId: c.diagnostic.id } });
  if (!b) return null;
  if (c.staff?.branchId && b.branchId && b.branchId !== c.staff.branchId) return null;
  return b;
}

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const c: any = await diagCtx(false, "orders.create");
  if (c.error) return c.error;
  const { id } = await params;
  const b = await load(c, id);
  if (!b) return NextResponse.json({ message: "Booking not found" }, { status: 404 });
  const items: any[] = Array.isArray(b.items) ? (b.items as any[]) : [];
  const pkgIds = items.filter((i) => i.type === "PACKAGE").map((i) => i.id);
  const pkgs = pkgIds.length
    ? await prisma.diagnosticPackage.findMany({ where: { id: { in: pkgIds }, diagnosticId: c.diagnostic.id }, select: { id: true, name: true, price: true, items: { select: { testId: true } } } })
    : [];
  const testIds = Array.from(new Set([
    ...items.filter((i) => i.type === "TEST").map((i) => i.id as string),
    ...pkgs.flatMap((p) => p.items.map((x) => x.testId)),
  ]));
  return NextResponse.json({
    success: true,
    booking: b,
    testIds,
    packages: pkgs.map((p) => ({ id: p.id, name: p.name, price: Number(p.price), testIds: p.items.map((x) => x.testId) })),
  });
}

const Body = z.object({
  action: z.enum(["CONFIRM", "CANCEL", "NO_SHOW", "COMPLETE", "EDIT"]),
  reason: z.string().trim().max(300).optional(),
  orderId: z.string().optional(),
  preferredDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  preferredSlot: z.enum(["MORNING", "NOON", "EVENING"]).optional().nullable(),
  note: z.string().trim().max(500).optional().nullable(),
});

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const c: any = await diagCtx(false, "orders.create");
  if (c.error) return c.error;
  const { id } = await params;
  const b = await load(c, id);
  if (!b) return NextResponse.json({ message: "Booking not found" }, { status: 404 });
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ message: "Invalid data" }, { status: 400 });
  const d = p.data;
  const open = b.status === "PENDING" || b.status === "CONFIRMED";
  const data: any = { handledBy: c.user.id, handledAt: new Date() };
  if (d.action === "CONFIRM") {
    if (b.status !== "PENDING") return NextResponse.json({ message: "Shudhu pending booking confirm kora jay" }, { status: 400 });
    data.status = "CONFIRMED";
  } else if (d.action === "CANCEL") {
    if (!open) return NextResponse.json({ message: "This booking cannot be cancelled" }, { status: 400 });
    if (!d.reason) return NextResponse.json({ message: "Enter a cancellation reason" }, { status: 400 });
    data.status = "CANCELLED"; data.cancelReason = d.reason;
  } else if (d.action === "NO_SHOW") {
    if (!open) return NextResponse.json({ message: "This booking cannot be marked no-show" }, { status: 400 });
    data.status = "NO_SHOW";
  } else if (d.action === "COMPLETE") {
    if (!open) return NextResponse.json({ message: "This booking cannot be completed" }, { status: 400 });
    data.status = "COMPLETED"; if (d.orderId) data.orderId = d.orderId;
  } else {
    if (!open) return NextResponse.json({ message: "This booking cannot be edited" }, { status: 400 });
    if (d.preferredDate) data.preferredDate = d.preferredDate;
    if (d.preferredSlot !== undefined) data.preferredSlot = d.preferredSlot;
    if (d.note !== undefined) data.note = d.note || null;
  }
  await prisma.diagnosticBooking.update({ where: { id }, data });
  return NextResponse.json({ success: true });
}
