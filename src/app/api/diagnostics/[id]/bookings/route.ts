import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { limitByIp } from "@/lib/blood-rate-limit";
import { getCurrentUser } from "@/lib/auth/user";
import { dhakaDate } from "@/lib/diagnostic/hr";

const Body = z.object({
  name: z.string().trim().min(2).max(100),
  phone: z.string().trim(),
  age: z.coerce.number().int().min(0).max(130).optional(),
  gender: z.enum(["MALE", "FEMALE", "OTHER"]).optional(),
  address: z.string().trim().max(300).optional(),
  homeCollection: z.boolean().optional(),
  preferredDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  preferredSlot: z.enum(["MORNING", "NOON", "EVENING"]).optional(),
  note: z.string().trim().max(500).optional(),
  branchId: z.string().optional(),
  testIds: z.array(z.string()).max(50).default([]),
  packageIds: z.array(z.string()).max(10).default([]),
});

function normPhone(p: string) {
  const d = p.replace(/[^\d]/g, "");
  const n = d.startsWith("880") ? d.slice(2) : d;
  return /^01[3-9]\d{8}$/.test(n) ? n : null;
}

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const lim = limitByIp(req, "diag-booking", 5, 60 * 60 * 1000);
  if (!lim.ok) return NextResponse.json({ message: "Onek beshi request. Kichukkhon por try korun." }, { status: 429 });
  const { id } = await params;
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ message: "Tothyo thik nai" }, { status: 400 });
  const b = p.data;
  const phone = normPhone(b.phone);
  if (!phone) return NextResponse.json({ message: "Valid mobile number din (01XXXXXXXXX)" }, { status: 400 });
  if (!b.testIds.length && !b.packageIds.length) return NextResponse.json({ message: "Kothao ekta test ba package nirbachon korun" }, { status: 400 });

  const today = dhakaDate();
  const max = dhakaDate(new Date(Date.now() + 30 * 86400000));
  if (b.preferredDate < today || b.preferredDate > max)
    return NextResponse.json({ message: "Tarikh aj theke 30 diner moddhe hote hobe" }, { status: 400 });

  const d = await prisma.diagnostic.findFirst({
    where: { id, user: { status: "APPROVED" } },
    select: { id: true, homeCollection: true },
  });
  if (!d) return NextResponse.json({ message: "Center paowa jayni" }, { status: 404 });
  if (b.homeCollection && !d.homeCollection) return NextResponse.json({ message: "Ei center-e home collection nai" }, { status: 400 });
  if (b.homeCollection && !b.address) return NextResponse.json({ message: "Home collection-er jonno thikana din" }, { status: 400 });

  let branchId: string | null = null;
  if (b.branchId) {
    const br = await prisma.diagnosticBranch.findFirst({ where: { id: b.branchId, diagnosticId: id, isActive: true }, select: { id: true } });
    if (!br) return NextResponse.json({ message: "Branch paowa jayni" }, { status: 400 });
    branchId = br.id;
  }

  const pkgs = await prisma.diagnosticPackage.findMany({
    where: { id: { in: b.packageIds }, diagnosticId: id, isActive: true },
    select: { id: true, name: true, price: true, items: { select: { testId: true } } },
  });
  if (pkgs.length !== new Set(b.packageIds).size) return NextResponse.json({ message: "Package paowa jayni" }, { status: 400 });
  const covered = new Set<string>();
  pkgs.forEach((k) => k.items.forEach((i) => covered.add(i.testId)));
  const ids = Array.from(new Set(b.testIds)).filter((t) => !covered.has(t));
  const tests = await prisma.diagnosticTest.findMany({
    where: { id: { in: ids }, diagnosticId: id, isActive: true },
    select: { id: true, name: true, price: true },
  });
  if (tests.length !== ids.length) return NextResponse.json({ message: "Test paowa jayni" }, { status: 400 });

  const items = [
    ...pkgs.map((k) => ({ type: "PACKAGE", id: k.id, name: k.name, price: Number(k.price) })),
    ...tests.map((t) => ({ type: "TEST", id: t.id, name: t.name, price: Number(t.price) })),
  ];
  const total = items.reduce((a, i) => a + i.price, 0);

  let userId: string | null = null;
  try { userId = (await getCurrentUser())?.id || null; } catch {}

  const ymd = today.replace(/-/g, "").slice(2);
  for (let i = 0; i < 5; i++) {
    const bookingNo = "BK-" + ymd + "-" + String(Math.floor(1000 + Math.random() * 9000));
    try {
      const row = await prisma.diagnosticBooking.create({
        data: {
          diagnosticId: id, branchId, bookingNo, userId, name: b.name, phone, age: b.age ?? null,
          gender: b.gender ?? null, address: b.address || null, homeCollection: !!b.homeCollection,
          preferredDate: b.preferredDate, preferredSlot: b.preferredSlot ?? null, note: b.note || null,
          items: items as any, total,
        },
        select: { id: true, bookingNo: true, total: true },
      });
      return NextResponse.json({ success: true, booking: { id: row.id, bookingNo: row.bookingNo, total: Number(row.total) } });
    } catch (e: any) {
      if (e?.code !== "P2002") return NextResponse.json({ message: "Booking save hoyni" }, { status: 500 });
    }
  }
  return NextResponse.json({ message: "Abar try korun" }, { status: 500 });
}
