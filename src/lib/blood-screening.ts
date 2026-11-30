// Donor health screening.
// Questions and deferral periods are UNCONFIRMED: a doctor / blood bank
// must review them before launch (same as blood-rules.ts).
// Answers are NEVER stored, only the result (screenedAt / deferUntil).

export const PERMANENT_DAYS = 36500;

export const SCREENING_QUESTIONS = [
  { id: "unwell", text: "Do you have fever, cold, cough, sore throat or feel unwell today?", days: 14 },
  { id: "antibiotics", text: "Are you taking antibiotics, or finished a course in the last 7 days?", days: 7 },
  { id: "vaccine", text: "Did you receive any vaccination in the last 4 weeks?", days: 28 },
  { id: "dental", text: "Did you have a tooth extraction or dental surgery in the last week?", days: 7 },
  { id: "alcohol", text: "Did you drink alcohol in the last 24 hours?", days: 1 },
  { id: "tattoo", text: "Tattoo, piercing or acupuncture in the last 6 months?", days: 180 },
  { id: "surgery", text: "Major surgery or blood transfusion in the last 6 months?", days: 180 },
  { id: "pregnancy", text: "Pregnant, breastfeeding, or gave birth in the last 6 months?", days: 180 },
  { id: "illness", text: "Do you have a serious ongoing illness (heart, kidney, cancer, uncontrolled diabetes, epilepsy)?", days: 365 },
  { id: "malaria", text: "In the last 4 weeks did you have fever, dengue or malaria, or visit a malaria-prone area?", days: 28 },
  { id: "infection", text: "Have you ever tested positive for HIV, Hepatitis B or Hepatitis C?", days: PERMANENT_DAYS },
] as const;

export type ScreeningResult =
  | { status: "invalid" }
  | { status: "ok" }
  | { status: "defer"; until: Date; ids: string[] };

export function screenDonor(answers: unknown, now: Date = new Date()): ScreeningResult {
  if (!answers || typeof answers !== "object" || Array.isArray(answers)) return { status: "invalid" };
  const a = answers as Record<string, unknown>;
  let maxDays = 0;
  const ids: string[] = [];
  for (const q of SCREENING_QUESTIONS) {
    const v = a[q.id];
    if (typeof v !== "boolean") return { status: "invalid" };
    if (v) {
      ids.push(q.id);
      maxDays = Math.max(maxDays, q.days);
    }
  }
  if (ids.length === 0) return { status: "ok" };
  return { status: "defer", until: new Date(now.getTime() + maxDays * 86400000), ids };
}
