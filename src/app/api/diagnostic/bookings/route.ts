import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { diagCtx } from "@/lib/diagnostic/api";

export async function GET(req: Request) {
  const c: any = await diagCtx(false, "orders.create");
  if (c.error) return c.error;
  const u = new URL(req.url);
  const status = u.searchParams.get("status");
  const date = u.searchParams.get("date");
  const q = (u.searchParams.get("q") || "").trim();
  const and: any[] = [{ diagnosticId: c.diagnostic.id }];
  if (c.staff?.branchId) and.push({ OR: [{ branchId: c.staff.branchId }, { branchId: null }] });
  if (status && status !== "ALL") and.push({ status });
  if (date) and.push({ preferredDate: date });
  if (q) and.push({ OR: [{ name: { contains: q, mode: "insensitive" } }, { phone: { contains: q } }, { bookingNo: { contains: q, mode: "insensitive" } }] });
  const [bookings, counts] = await Promise.all([
    prisma.diagnosticBooking.findMany({ where: { AND: and }, orderBy: [{ preferredDate: "asc" }, { createdAt: "desc" }], take: 200 }),
    prisma.diagnosticBooking.groupBy({ by: ["status"], where: { diagnosticId: c.diagnostic.id }, _count: true }),
  ]);
  const cnt: Record<string, number> = {};
  counts.forEach((x: any) => (cnt[x.status] = x._count));
  return NextResponse.json({ success: true, bookings, counts: cnt });
}
