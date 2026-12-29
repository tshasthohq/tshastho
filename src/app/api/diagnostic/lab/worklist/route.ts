import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { diagCtx, deptScope, deptAllowed } from "@/lib/diagnostic/api";
import { deptOfTest } from "@/lib/diagnostic/perms";

const STATUSES = ["PENDING", "SAMPLE_COLLECTED", "RESULT_ENTERED", "VERIFIED", "APPROVED"];

export async function GET(req: Request) {
  const c = await diagCtx(false, ["lab.enter", "lab.verify", "sample.collect"]);
  if (c.error) return c.error;
  const diagnosticId = c.diagnostic.id;
  const sp = new URL(req.url).searchParams;
  const status = sp.get("status") || "PENDING";
  const q = (sp.get("q") || "").trim();
  if (!STATUSES.includes(status)) return NextResponse.json({ message: "Invalid status" }, { status: 400 });
  // Date filter (optional): from/to Asia/Dhaka din. Na dile All — purano overdue
  // sample queue theke hariye jabe na. Protita tab-er nijer date:
  // PENDING=order date, SAMPLE_COLLECTED=sample date, RESULT_ENTERED=result date,
  // VERIFIED/APPROVED=verify date; oi date na thakle order date.
  const okDay = (x: string | null) => !!x && /^\d{4}-\d{2}-\d{2}$/.test(x);
  let fromD = okDay(sp.get("from")) ? sp.get("from")! : "";
  let toD = okDay(sp.get("to")) ? sp.get("to")! : "";
  if (fromD && toD && fromD > toD) [fromD, toD] = [toD, fromD];
  const range = fromD && toD ? { gte: new Date(`${fromD}T00:00:00+06:00`), lte: new Date(`${toD}T23:59:59.999+06:00`) } : null;
  const dateWhere = (st: string): any => {
    if (!range) return {};
    const field = st === "SAMPLE_COLLECTED" ? "sampleCollectedAt"
      : st === "RESULT_ENTERED" ? "resultEnteredAt"
      : st === "VERIFIED" || st === "APPROVED" ? "verifiedAt" : null;
    if (!field) return {}; // PENDING: order date orderWhere-e boshe
    return { OR: [{ [field]: range }, { [field]: null, order: { createdAt: range } }] };
  };

  const orderWhere: any = { diagnosticId, status: { not: "CANCELLED" }, ...(range && status === "PENDING" ? { createdAt: range } : {}) };
  if (q) {
    orderWhere.OR = [
      { orderNo: { contains: q, mode: "insensitive" } },
      { patient: { name: { contains: q, mode: "insensitive" } } },
      { patient: { phone: { contains: q } } },
    ];
  }

  const now = new Date();
  const openWhere: any = { status: { in: ["PENDING", "SAMPLE_COLLECTED", "RESULT_ENTERED"] }, order: { diagnosticId, status: { not: "CANCELLED" } } };
  const [items, grouped, overdue, dueSoon] = await Promise.all([
    prisma.diagnosticOrderItem.findMany({ relationLoadStrategy: "join",
      where: { status: status as any, ...dateWhere(status), order: orderWhere },
      orderBy: { promisedAt: "asc" },
      take: 200,
      include: {
        order: {
          select: {
            id: true, orderNo: true, createdAt: true,
            patient: { select: { name: true, phone: true, patientNo: true, age: true, ageUnit: true, gender: true } }, // phone: page now searches the cached tab client-side
          },
        },
        test: {
          select: { sampleType: true, fastingRequired: true, resultTemplate: true, departmentId: true, department: { select: { name: true } } },
        },
      },
    }),
    Promise.all(STATUSES.map((st) =>
      prisma.diagnosticOrderItem.count({
        where: { status: st as any, ...dateWhere(st), order: { diagnosticId, status: { not: "CANCELLED" }, ...(range && st === "PENDING" ? { createdAt: range } : {}) } },
      }).then((c) => ({ status: st, _count: { _all: c } }))
    )),
    // Global promised-time alerts across every open step (the page KPI must not
    // shrink to whichever tab is open). Verified/approved items are never overdue.
    prisma.diagnosticOrderItem.count({ where: { ...openWhere, promisedAt: { lt: now } } }),
    prisma.diagnosticOrderItem.count({ where: { ...openWhere, promisedAt: { gte: now, lte: new Date(now.getTime() + 2 * 3600 * 1000) } } }),
  ]);

  const counts: Record<string, number> = {};
  for (const g of grouped) counts[g.status] = g._count._all;
  // v14 department lock: Lab account USG/X-Ray dekhbe na, Reporting sob imaging dekhbe
  const scope = deptScope(c);
  let outItems: any[] = items as any[];
  if (scope.length) {
    outItems = outItems.filter((it: any) => deptAllowed(c, deptOfTest(it.testName ?? it.name ?? "", it.test?.department?.name)));
    // count-o department onujayi (halka query, sudhu naam)
    await Promise.all(STATUSES.map(async (st) => {
      const rows = await prisma.diagnosticOrderItem.findMany({
        where: { status: st as any, order: { diagnosticId, status: { not: "CANCELLED" } } },
        select: { testName: true, test: { select: { department: { select: { name: true } } } } } as any,
        take: 1000,
      }).catch(() => [] as any[]);
      counts[st] = (rows as any[]).filter((x: any) => deptAllowed(c, deptOfTest(x.testName ?? "", x.test?.department?.name))).length;
    }));
  }
  return NextResponse.json({ success: true, items: outItems, counts, departments: scope, alerts: { overdue, dueSoon }, range: range ? { from: fromD, to: toD } : null });
}
