import { DONATION_GAP_DAYS } from "@/lib/blood-rules";

export const MILESTONES = [
  { n: 1, label: "First Drop" },
  { n: 5, label: "Bronze Hero" },
  { n: 10, label: "Silver Hero" },
  { n: 25, label: "Gold Hero" },
  { n: 50, label: "Platinum Hero" },
] as const;

export function badgeFor(total: number) {
  const t = Math.max(0, Math.floor(total || 0));
  let current: (typeof MILESTONES)[number] | null = null;
  let next: (typeof MILESTONES)[number] | null = null;
  for (const m of MILESTONES) {
    if (t >= m.n) current = m;
    else { next = m; break; }
  }
  return { current, next, toNext: next ? next.n - t : 0 };
}

export function nextEligibleDate(last: Date | string | null | undefined, gender?: string | null): Date | null {
  if (!last) return null;
  const d = new Date(last);
  if (isNaN(+d)) return null;
  const gap = gender === "FEMALE" ? DONATION_GAP_DAYS.female : DONATION_GAP_DAYS.male;
  return new Date(+d + gap * 24 * 3600 * 1000);
}
