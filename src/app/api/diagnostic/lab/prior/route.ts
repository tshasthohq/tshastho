import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { diagCtx } from "@/lib/diagnostic/api";

export async function GET(req: Request) {
  const c: any = await diagCtx(false);
  if (c.error) return c.error;
  const did = c.diagnostic.id as string;
  const itemId = new URL(req.url).searchParams.get("itemId") || "";
  const item = await prisma.diagnosticOrderItem.findFirst({
    where: { id: itemId, order: { diagnosticId: did } },
    select: { testId: true, order: { select: { patientId: true } } },
  });
  if (!item) return NextResponse.json({ message: "Paoa jayni" }, { status: 404 });
  const rows = await prisma.diagnosticOrderItem.findMany({
    where: { testId: item.testId, id: { not: itemId }, resultEnteredAt: { not: null }, order: { diagnosticId: did, patientId: item.order.patientId } },
    orderBy: { order: { createdAt: "desc" } },
    take: 3,
    select: { results: true, interpretation: true, status: true, order: { select: { orderNo: true, createdAt: true } } },
  });
  return NextResponse.json({
    success: true,
    rows: rows.map((r: any) => ({
      date: r.order.createdAt,
      orderNo: r.order.orderNo,
      status: r.status,
      interpretation: r.interpretation || "",
      text: (Array.isArray(r.results) ? (r.results as any[]) : [])
        .filter((x: any) => x && x.value)
        .map((x: any) => `${x.name ? x.name + ": " : ""}${x.value}${x.unit ? " " + x.unit : ""}`)
        .join("\n")
        .slice(0, 1800),
    })),
  });
}
