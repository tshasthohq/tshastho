import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { diagCtx } from "@/lib/diagnostic/api";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const c = await diagCtx(true);
  if (c.error) return c.error;
  const { id } = await params;
  const [run, lines] = await Promise.all([prisma.diagnosticPayrollRun.findFirst({ where: { id, diagnosticId: c.diagnostic.id } }), prisma.diagnosticPayrollLine.findMany({ where: { runId: id } })]);
  if (!run) return NextResponse.json({ message: "Run not found" }, { status: 404 });
    const [staff, profiles] = await Promise.all([prisma.diagnosticStaff.findMany({ where: { id: { in: lines.map((l) => l.staffId) } } }), prisma.diagnosticStaffProfile.findMany({ where: { staffId: { in: lines.map((l) => l.staffId) } } })]);
  const users = await prisma.user.findMany({ where: { id: { in: staff.map((s) => s.userId) } }, select: { id: true, name: true, phone: true } });
  const um = new Map(users.map((u) => [u.id, u]));
  const sm = new Map(staff.map((s) => [s.id, s]));
  const pm = new Map(profiles.map((p) => [p.staffId, p]));
  const q = (v: any) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const rows = lines
    .map((l) => {
      const s = sm.get(l.staffId); const u = s ? um.get(s.userId) : null;
      const net = Number(l.netPay), paid = Number(l.paidAmount);
      return { name: u?.name || "Staff", phone: u?.phone || "", role: pm.get(l.staffId)?.designation || s?.role || "", net, paid, due: Math.max(0, net - paid) };
    })
    .sort((a, b) => a.name.localeCompare(b.name));
  const head = ["Name", "Mobile (bKash/Nagad)", "Designation", "Net pay", "Already paid", "Due (pay this)"];
  const csv = [head.map(q).join(","), ...rows.map((r) => [r.name, r.phone, r.role, r.net.toFixed(2), r.paid.toFixed(2), r.due.toFixed(2)].map(q).join(","))].join("\n");
  return new NextResponse("\uFEFF" + csv, {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="payment-sheet-${run.month}.csv"` },
  });
}
