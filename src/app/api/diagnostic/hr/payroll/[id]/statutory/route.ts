import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { diagCtx } from "@/lib/diagnostic/api";
import { writeAudit } from "@/lib/diagnostic/audit";

const n = (v: any) => Number(v || 0);
const r2 = (x: number) => Math.round(x * 100) / 100;

async function totals(did: string, runId: string) {
  const lines = await prisma.diagnosticPayrollLine.findMany({ where: { diagnosticId: did, runId }, select: { snapshot: true } });
  let pf = 0, pfEmployer = 0, tax = 0;
  for (const l of lines) {
    const st: any = (l.snapshot as any)?.statutory;
    if (!st) continue;
    pf += n(st.pf); pfEmployer += n(st.pfEmployer); tax += n(st.tax);
  }
  const done = await prisma.diagnosticExpense.findMany({
    where: { diagnosticId: did, voidedAt: null, note: { startsWith: "PAYROLL-" } },
    select: { note: true },
  });
  const has = (k: string) => done.some((e) => (e.note || "").startsWith(`PAYROLL-${k}:${runId}`));
  return { pf: r2(pf), pfEmployer: r2(pfEmployer), tax: r2(tax), pfDone: has("PF"), taxDone: has("TAX") };
}

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const c: any = await diagCtx(true);
  if (c.error) return c.error;
  const { id } = await params;
  const run = await prisma.diagnosticPayrollRun.findFirst({ where: { id, diagnosticId: c.diagnostic.id }, select: { id: true } });
  if (!run) return NextResponse.json({ message: "Run paowa jayni" }, { status: 404 });
  return NextResponse.json({ success: true, ...(await totals(c.diagnostic.id, id)) });
}

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const c: any = await diagCtx(true);
  if (c.error) return c.error;
  const did = c.diagnostic.id as string;
  const { id } = await params;
  const b: any = await req.json().catch(() => ({}));
  const kind = b.kind === "TAX" ? "TAX" : b.kind === "PF" ? "PF" : null;
  const method = ["CASH", "BANK", "BKASH"].includes(b.method) ? b.method : "BANK";
  if (!kind) return NextResponse.json({ message: "kind thik nai" }, { status: 400 });
  const run = await prisma.diagnosticPayrollRun.findFirst({ where: { id, diagnosticId: did } });
  if (!run) return NextResponse.json({ message: "Run paowa jayni" }, { status: 404 });
  if (run.status !== "LOCKED") return NextResponse.json({ message: "Age run lock korun" }, { status: 409 });

  const t = await totals(did, id);
  if ((kind === "PF" && t.pfDone) || (kind === "TAX" && t.taxDone)) return NextResponse.json({ message: "Ei run-er jonno age-i jama dewa hoyeche" }, { status: 409 });
  const amount = kind === "PF" ? r2(t.pf + t.pfEmployer) : t.tax;
  if (amount <= 0) return NextResponse.json({ message: "Kono " + (kind === "PF" ? "PF" : "tax") + " nai" }, { status: 400 });

  const note = `PAYROLL-${kind}:${id} ${run.month}` + (kind === "PF" ? ` (staff ${t.pf} + malik ${t.pfEmployer})` : "");
  await prisma.diagnosticExpense.create({
    data: { diagnosticId: did, date: new Date(), category: kind === "PF" ? "PF Deposit" : "Tax Deposit", amount, method, note, createdBy: c.user.id },
  });
  await writeAudit(prisma, { diagnosticId: did, entity: "PAYROLL_RUN", entityId: id, entityLabel: String(run.month), action: "UPDATE", user: c.user, reason: `${kind} deposit ${amount}` } as any);
  return NextResponse.json({ success: true, amount });
}
