/** @jest-environment node */
import { screenDonor, SCREENING_QUESTIONS, PERMANENT_DAYS } from "@/lib/blood-screening";

const all = (v: boolean) => Object.fromEntries(SCREENING_QUESTIONS.map((q) => [q.id, v]));
const now = new Date("2026-01-01T00:00:00Z");
const days = (d: Date) => Math.round((+d - +now) / 86400000);

describe("screenDonor", () => {
  it("passes when every answer is no", () => {
    expect(screenDonor(all(false), now)).toEqual({ status: "ok" });
  });
  it("rejects missing, non-boolean or malformed answers", () => {
    expect(screenDonor(undefined).status).toBe("invalid");
    expect(screenDonor([]).status).toBe("invalid");
    expect(screenDonor("x").status).toBe("invalid");
    const a: any = all(false); delete a.unwell;
    expect(screenDonor(a).status).toBe("invalid");
    expect(screenDonor({ ...all(false), unwell: "no" }).status).toBe("invalid");
  });
  it("defers by the longest applicable period", () => {
    const r: any = screenDonor({ ...all(false), alcohol: true, tattoo: true }, now);
    expect(r.status).toBe("defer");
    expect(days(r.until)).toBe(180);
    expect(r.ids.sort()).toEqual(["alcohol", "tattoo"]);
  });
  it("defers a short issue briefly", () => {
    const r: any = screenDonor({ ...all(false), alcohol: true }, now);
    expect(days(r.until)).toBe(1);
  });
  it("treats a positive infection answer as permanent", () => {
    const r: any = screenDonor({ ...all(false), infection: true }, now);
    expect(days(r.until)).toBe(PERMANENT_DAYS);
  });
});
