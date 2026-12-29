export const n = (x: unknown) => Number(x ?? 0);
export const r2 = (x: number) => Math.round(x * 100) / 100;
export const dead = (s: unknown) => ["CANCELLED", "VOID", "VOIDED"].includes(String(s));
const TZ = 6 * 3600 * 1000;
export const ymd = (d: Date) => new Date(d.getTime() + TZ).toISOString().slice(0, 10);
const okDay = (s?: string | null) => {
  if (!s || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(`${s}T00:00:00+06:00`);
  return !Number.isNaN(d.getTime()) && ymd(d) === s; // 2026-02-31 er moto vul date bad
};

export function rangeOf(from?: string | null, to?: string | null) {
  let f = okDay(from) ? (from as string) : ymd(new Date());
  let e = okDay(to) ? (to as string) : f;
  if (f > e) [f, e] = [e, f]; // ulta range dileo hisab ulta hobe na
  return {
    from: f,
    to: e,
    gte: new Date(`${f}T00:00:00+06:00`),
    lte: new Date(`${e}T23:59:59.999+06:00`),
  };
}

export async function cashFlow(db: any, diagnosticId: string, gte: Date, lte: Date) {
  const [pays, exps, outs] = await Promise.all([
    db.diagnosticOrderPayment.findMany({
      where: { createdAt: { gte, lte }, order: { diagnosticId } },
      select: { amount: true, method: true, isRefund: true, createdAt: true },
    }),
    db.diagnosticExpense.findMany({
      where: { diagnosticId, date: { gte, lte }, voidedAt: null },
      select: { amount: true, method: true, category: true },
    }),
    db.diagnosticCommissionPayout.findMany({
      where: { diagnosticId, paidAt: { gte, lte }, voidedAt: null },
      select: { amount: true, method: true },
    }),
  ]);
  const cash = (m: unknown) => String(m ?? "").trim().toUpperCase().replace(/[\s_-]+/g, "") === "CASH";
  const cashIn = r2(pays.filter((p: any) => !p.isRefund && cash(p.method)).reduce((s: number, p: any) => s + Math.abs(n(p.amount)), 0));
  const cashRefund = r2(pays.filter((p: any) => p.isRefund && cash(p.method)).reduce((s: number, p: any) => s + Math.abs(n(p.amount)), 0));
  const cashExp = r2(exps.filter((e: any) => cash(e.method)).reduce((s: number, e: any) => s + n(e.amount), 0));
  const cashComm = r2(outs.filter((o: any) => cash(o.method)).reduce((s: number, o: any) => s + n(o.amount), 0));
  return { pays, exps, outs, cashIn, cashRefund, cashExp, cashComm, expected: r2(cashIn - cashRefund - cashExp - cashComm) };
}

export const todayRange = () => rangeOf(ymd(new Date()), ymd(new Date())); // Accounts default: ajker hisab (Asia/Dhaka)
