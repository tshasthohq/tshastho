import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth/guards";

export const dynamic = "force-dynamic";
const db: any = prisma;
const n = (v: any) => Number(v || 0);
const r2 = (v: number) => Math.round(v * 100) / 100;

export async function GET() {
  const auth = await requireRole(["SUPER_ADMIN"]);
  if (auth.error) return auth.error;

  const [sums, recent] = await Promise.all([
    db.riderLedger.groupBy({ by: ["riderId", "type"], _sum: { amount: true } }),
    db.riderLedger.findMany({ orderBy: { createdAt: "desc" }, take: 30 }),
  ]);

  const bal = new Map<string, number>();
  for (const s of sums) {
    const sign = s.type === "SHORTFALL" ? 1 : -1;
    bal.set(s.riderId, (bal.get(s.riderId) || 0) + sign * n(s._sum.amount));
  }
  const ids = Array.from(new Set([...Array.from(bal.keys()), ...recent.map((x: any) => x.riderId)])) as string[];
  const riders = await db.deliveryRider.findMany({ where: { id: { in: ids } }, select: { id: true, name: true, phone: true } });
  const rMap = new Map<string, any>(riders.map((x: any) => [x.id, x] as [string, any]));

  const owing = Array.from(bal.entries())
    .filter(([, v]) => v > 0.009)
    .map(([riderId, v]) => ({ riderId, name: rMap.get(riderId)?.name || "Unknown rider", phone: rMap.get(riderId)?.phone || "", balance: r2(v) }))
    .sort((a, b) => b.balance - a.balance);

  return NextResponse.json({
    success: true,
    owing,
    total: r2(owing.reduce((a, o) => a + o.balance, 0)),
    history: recent.map((x: any) => ({
      id: x.id, type: x.type, amount: n(x.amount), note: x.note, createdAt: x.createdAt,
      riderName: rMap.get(x.riderId)?.name || "Unknown rider",
    })),
  });
}

export async function POST(req: Request) {
  const auth = await requireRole(["SUPER_ADMIN"]);
  if (auth.error) return auth.error;
  const actorId = (auth.user as any).id as string;

  const b = await req.json().catch(() => ({}));
  if (b.action !== "repay" || !b.riderId) return NextResponse.json({ message: "Invalid request" }, { status: 400 });
  const amount = r2(Number(b.amount));
  if (!Number.isFinite(amount) || amount <= 0) return NextResponse.json({ message: "Enter a valid amount" }, { status: 400 });
  const riderId = String(b.riderId);

  try {
    const out = await prisma.$transaction(async (tx: any) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${"riderledger|" + riderId}))`;
      const rows = await tx.riderLedger.groupBy({ by: ["type"], where: { riderId }, _sum: { amount: true } });
      let balance = 0;
      for (const r of rows) balance += (r.type === "SHORTFALL" ? 1 : -1) * n(r._sum.amount);
      balance = r2(balance);
      if (balance <= 0) throw new Error("This rider owes nothing");
      if (amount > balance + 0.009) throw new Error(`The rider owes only ৳${balance.toFixed(2)}`);
      await tx.riderLedger.create({
        data: { riderId, type: "REPAYMENT", amount, note: b.note ? String(b.note).trim().slice(0, 200) : "Repaid", actorId },
      });
      return { paid: amount, remaining: r2(balance - amount) };
    }, { timeout: 20000, maxWait: 10000 });
    return NextResponse.json({ success: true, ...out });
  } catch (e: any) {
    return NextResponse.json({ message: e?.message || "Failed" }, { status: 400 });
  }
}
