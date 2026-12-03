import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { mgrCtx, scopeIds, staffNames } from "@/lib/diagnostic/hrMgr";
import { resolvePolicy, dhakaDate } from "@/lib/diagnostic/hr";

const r2 = (x: number) => Math.round(x * 100) / 100;
const ms = (d: string) => Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10));

export async function GET() {
  const a = await mgrCtx();
  if (a.err) return a.err;
  const c = a.c, mgr = a.mgr;
  const did = c.diagnostic.id as string;
  const today = dhakaDate();
  const pol: any = await resolvePolicy(did, { date: today, branchId: mgr?.branchId || null });
  const g = pol.gratuity || { enabled: false, afterYears: 5, daysPerYear: 30 };
  const ids = await scopeIds(did, mgr);

  const staff = await prisma.diagnosticStaff.findMany({
    where: { diagnosticId: did, ...(ids ? { id: { in: ids } } : {}) },
    select: { id: true, isActive: true },
  });
  const [profiles, structs] = await Promise.all([
    prisma.diagnosticStaffProfile.findMany({ where: { diagnosticId: did } }),
    prisma.diagnosticSalaryStructure.findMany({ where: { diagnosticId: did, effectiveFrom: { lte: today } }, orderBy: [{ effectiveFrom: "asc" }, { createdAt: "asc" }] }),
  ]);
  const pm = new Map<string, any>(profiles.map((p: any) => [p.staffId, p]));
  const sm = new Map<string, any>();
  for (const s of structs) sm.set(s.staffId, s);
  const names = await staffNames(staff.map((s) => s.id));

  const rows = staff.map((st) => {
    const p = pm.get(st.id);
    const join: string | null = p?.joinDate || null;
    const exit: string | null = p?.exitDate || null;
    const end = exit && exit < today ? exit : today;
    const basic = Number(sm.get(st.id)?.basic || 0);
    let years = 0, fullYears = 0;
    if (join && end >= join) {
      years = (ms(end) - ms(join)) / 86400000 / 365.25;
      fullYears = Math.floor(years);
    }
    const eligible = !!g.enabled && !!join && fullYears >= Number(g.afterYears || 0) && fullYears > 0;
    const amount = eligible ? r2((basic / 30) * Number(g.daysPerYear || 0) * fullYears) : 0;
    return {
      staffId: st.id, name: names.get(st.id) || "Staff", status: p?.employmentStatus || (st.isActive ? "ACTIVE" : "INACTIVE"),
      joinDate: join, exitDate: exit, years: r2(years), fullYears, basic, eligible, amount,
    };
  }).sort((x, y) => y.amount - x.amount);

  return NextResponse.json({
    enabled: !!g.enabled, afterYears: g.afterYears, daysPerYear: g.daysPerYear,
    total: r2(rows.reduce((s, r) => s + r.amount, 0)), rows,
  });
}
