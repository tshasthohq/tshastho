export type CP = { id: string; amount: number; t: number };
const r2 = (x: number) => Math.round(x * 100) / 100;

// Explicit order allocations first (capped at each commission); the rest of every payout is paid oldest-order-first (FIFO).
export function computePaid(
  live: CP[],
  pays: { id: string; amount: number }[],
  allocs: { payoutId: string; commissionId: string; amount: number }[],
) {
  const liveIds = new Set(live.map((x) => x.id));
  const payIds = new Set(pays.map((p) => p.id));
  const explicit = new Map<string, number>();
  for (const a of allocs) {
    if (!liveIds.has(a.commissionId) || !payIds.has(a.payoutId)) continue;
    explicit.set(a.commissionId, (explicit.get(a.commissionId) ?? 0) + a.amount);
  }
  let rem = pays.reduce((s, p) => s + p.amount, 0);
  const applied = new Map<string, number>();
  for (const x of live) {
    const ex = Math.min(explicit.get(x.id) ?? 0, x.amount);
    applied.set(x.id, ex);
    rem -= ex;
  }
  rem = r2(Math.max(rem, 0));
  const out = new Map<string, number>();
  for (const x of [...live].sort((a, b) => a.t - b.t)) {
    const ex = applied.get(x.id) ?? 0;
    const f = Math.min(Math.max(x.amount - ex, 0), rem);
    rem = r2(rem - f);
    out.set(x.id, r2(ex + f));
  }
  return out;
}
