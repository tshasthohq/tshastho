import { NextResponse } from "next/server";
import { hrCtx } from "@/lib/diagnostic/hrAccess";
import { monthSummary } from "@/lib/diagnostic/attendanceSummary";
import { dhakaDate } from "@/lib/diagnostic/hr";

export async function GET(req: Request) {
  const c = await hrCtx();
  if (c.error) return c.error;
  const u = new URL(req.url);
  const month = u.searchParams.get("month") || dhakaDate().slice(0, 7);
  if (!/^\d{4}-\d{2}$/.test(month)) return NextResponse.json({ message: "Invalid month" }, { status: 400 });
  const branchId = c.scopeBranch || u.searchParams.get("branchId") || undefined;
  const data = await monthSummary(c.diagnostic.id, month, { branchId });

  if (u.searchParams.get("format") === "csv") {
    const head = ["Name", "Role", "Present", "Late", "Absent", "Paid Leave", "Unpaid Leave", "Off", "Holiday", "Worked on off day", "Late count", "OT hours", "Worked hours", ...data.rows[0]?.days.map((_, i) => String(i + 1)) ?? []];
    const q = (v: any) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const lines = [head.map(q).join(",")];
    for (const r of data.rows)
      lines.push([r.name, r.role, r.present, r.late, r.absent, r.paidLeave, r.unpaidLeave, r.off, r.holiday, r.offDayWorked, r.lateCount, (r.overtimeMin / 60).toFixed(1), (r.workedMin / 60).toFixed(1), ...r.days].map(q).join(","));
    return new NextResponse("\uFEFF" + lines.join("\n"), {
      headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="attendance-${month}.csv"` },
    });
  }
  return NextResponse.json(data);
}
