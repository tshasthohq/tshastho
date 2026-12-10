import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { diagCtx } from "@/lib/diagnostic/api";
import { n, r2, dead, ymd } from "@/lib/diagnostic/accounts";

export const dynamic = "force-dynamic";
const PAGE = 20;

export async function GET(req: Request) {
  const c: any = await diagCtx(false, "orders.view");
  if (c.error) return c.error;
  const did: string = c.diagnostic.id;
  const isOwner = c.user.role !== "DIAGNOSTIC_STAFF";
  const sp = new URL(req.url).searchParams;
  const q = (sp.get("q") || "").trim();
  const g = (sp.get("gender") || "").toLowerCase();
  const sort = sp.get("sort") || "new";
  const page = Math.max(1, Number(sp.get("page")) || 1);

  const where: any = { diagnosticId: did };
  if (q) where.OR = [{ phone: { contains: q } }, { name: { contains: q, mode: "insensitive" } }, { patientNo: { contains: q, mode: "insensitive" } }];
  if (g === "male") where.gender = { startsWith: "m", mode: "insensitive" };
  else if (g === "female") where.gender = { startsWith: "f", mode: "insensitive" };
  else if (g === "other") where.AND = [{ NOT: { gender: { startsWith: "m", mode: "insensitive" } } }, { NOT: { gender: { startsWith: "f", mode: "insensitive" } } }];

  const today = ymd(new Date());
  const monthStart = new Date(`${today.slice(0, 8)}01T00:00:00+06:00`);

  const [rows, total, newMonth, grp, male, female] = await Promise.all([
    prisma.diagnosticPatient.findMany({ where, orderBy: { createdAt: "desc" }, take: 5000 }),
    prisma.diagnosticPatient.count({ where: { diagnosticId: did } }),
    prisma.diagnosticPatient.count({ where: { diagnosticId: did, createdAt: { gte: monthStart } } }),
    prisma.diagnosticOrder.groupBy({
      by: ["patientId"], where: { diagnosticId: did, status: { notIn: ["CANCELLED"] as any } },
      _count: { _all: true }, _sum: { total: true, due: true }, _max: { createdAt: true },
    }),
    prisma.diagnosticPatient.count({ where: { diagnosticId: did, gender: { startsWith: "m", mode: "insensitive" } } }),
    prisma.diagnosticPatient.count({ where: { diagnosticId: did, gender: { startsWith: "f", mode: "insensitive" } } }),
  ]);
  const st = new Map<string, any>();
  for (const x of grp as any[]) st.set(x.patientId, { visits: x._count._all, billed: n(x._sum.total), due: n(x._sum.due), last: x._max.createdAt });
  const returning = (grp as any[]).filter((x) => x._count._all >= 2).length;

  let list = rows.map((p: any) => {
    const s = st.get(p.id) ?? { visits: 0, billed: 0, due: 0, last: null };
    return { id: p.id, patientNo: p.patientNo, name: p.name, phone: p.phone, age: p.age, ageUnit: p.ageUnit, gender: p.gender, address: p.address,
      createdAt: p.createdAt.toISOString(), visits: s.visits, last: s.last ? new Date(s.last).toISOString() : null,
      billed: isOwner ? r2(s.billed) : null, due: isOwner ? r2(s.due) : null, _b: s.billed, _l: s.last ? new Date(s.last).getTime() : 0 };
  });
  if (sort === "visits") list.sort((a, b) => b.visits - a.visits || b._l - a._l);
  else if (sort === "spend" && isOwner) list.sort((a, b) => b._b - a._b);
  else if (sort === "last") list.sort((a, b) => b._l - a._l);
  else if (sort === "name") list.sort((a, b) => a.name.localeCompare(b.name));

  const matched = list.length;
  const slice = list.slice((page - 1) * PAGE, page * PAGE).map(({ _b, _l, ...r }) => r);
  return NextResponse.json({
    success: true, role: isOwner ? "OWNER" : "STAFF", page, pages: Math.max(1, Math.ceil(matched / PAGE)), matched,
    stats: { total, newMonth, returning, male, female }, patients: slice, capped: matched >= 5000,
  });
}
