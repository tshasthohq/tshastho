import { NextResponse } from "next/server";
import { diagCtx } from "@/lib/diagnostic/api";
import { monthKpi } from "@/lib/diagnostic/kpi";
import { dhakaDate } from "@/lib/diagnostic/hr";

export async function GET(req: Request) {
  const c = await diagCtx(true);
  if (c.error) return c.error;
  const u = new URL(req.url);
  const month = u.searchParams.get("month") || dhakaDate().slice(0, 7);
  if (!/^\d{4}-\d{2}$/.test(month)) return NextResponse.json({ message: "Invalid month" }, { status: 400 });
  return NextResponse.json(await monthKpi(c.diagnostic.id, month, u.searchParams.get("branchId") || undefined));
}
