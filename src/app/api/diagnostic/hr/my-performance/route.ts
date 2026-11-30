import { NextResponse } from "next/server";
import { diagCtx } from "@/lib/diagnostic/api";
import { monthKpi } from "@/lib/diagnostic/kpi";
import { computeIncentives } from "@/lib/diagnostic/incentive";
import { resolvePolicy, dhakaDate } from "@/lib/diagnostic/hr";

export async function GET(req: Request) {
  const c = await diagCtx(false);
  if (c.error) return c.error;
  if (!c.staff) return NextResponse.json({ message: "Ei page shudhu staff-er jonno" }, { status: 400 });
  const month = new URL(req.url).searchParams.get("month") || dhakaDate().slice(0, 7);
  if (!/^\d{4}-\d{2}$/.test(month)) return NextResponse.json({ message: "Invalid month" }, { status: 400 });
  const did = c.diagnostic.id;
  const pol: any = await resolvePolicy(did, { date: dhakaDate(), branchId: c.staff.branchId || null });
  if (pol.kpi?.staffCanView === false) return NextResponse.json({ hidden: true });
  const [kpi, inc]: any[] = await Promise.all([monthKpi(did, month), computeIncentives(did, month)]);
  const rows: any[] = kpi.rows || [];
  const mine = rows.find((r) => r.staffId === c.staff.id) || null;
  const active = rows.filter((r) => r.score !== null);
  const rank = mine && mine.score !== null ? active.findIndex((r) => r.staffId === mine.staffId) + 1 : null;
  const items = (inc.items || []).filter((i: any) => i.staffId === c.staff.id);
  return NextResponse.json({
    hidden: false, month, targets: kpi.targets || null, me: mine, rank, total: active.length,
    incentive: { items, total: items.reduce((a: number, i: any) => a + Number(i.amount || 0), 0) },
  });
}
