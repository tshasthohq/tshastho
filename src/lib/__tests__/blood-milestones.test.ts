/** @jest-environment node */
import { badgeFor, nextEligibleDate } from "@/lib/blood-milestones";

describe("badgeFor", () => {
  it("no badge at 0, next is First Drop", () => {
    const b = badgeFor(0);
    expect(b.current).toBeNull();
    expect(b.next?.n).toBe(1);
    expect(b.toNext).toBe(1);
  });
  it("tiers and distance to the next one", () => {
    expect(badgeFor(1).current?.label).toBe("First Drop");
    expect(badgeFor(4).next?.n).toBe(5);
    expect(badgeFor(4).toNext).toBe(1);
    expect(badgeFor(10).current?.label).toBe("Silver Hero");
    expect(badgeFor(24).toNext).toBe(1);
  });
  it("top tier has no next", () => {
    const b = badgeFor(80);
    expect(b.current?.label).toBe("Platinum Hero");
    expect(b.next).toBeNull();
  });
  it("is safe for junk input", () => {
    expect(badgeFor(NaN).current).toBeNull();
    expect(badgeFor(-3).current).toBeNull();
  });
});

describe("nextEligibleDate", () => {
  const day = 24 * 3600 * 1000;
  const base = new Date("2026-01-01T00:00:00Z");
  it("null when never donated or invalid", () => {
    expect(nextEligibleDate(null, "MALE")).toBeNull();
    expect(nextEligibleDate("nope", "MALE")).toBeNull();
  });
  it("male 90 days, female 120 days", () => {
    expect(+nextEligibleDate(base, "MALE")! - +base).toBe(90 * day);
    expect(+nextEligibleDate(base, "FEMALE")! - +base).toBe(120 * day);
  });
});
