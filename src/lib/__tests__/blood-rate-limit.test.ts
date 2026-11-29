/** @jest-environment node */
import { limitByIp } from "@/lib/blood-rate-limit";

const req = (ip?: string) => new Request("http://x", { headers: ip ? { "x-nf-client-connection-ip": ip } : {} });

describe("blood rate limit", () => {
  it("blocks after the limit and reports retry time", () => {
    for (let i = 0; i < 3; i++) expect(limitByIp(req("1.1.1.1"), "t1", 3, 60000).ok).toBe(true);
    const r = limitByIp(req("1.1.1.1"), "t1", 3, 60000);
    expect(r.ok).toBe(false);
    expect(r.retryAfter).toBeGreaterThan(0);
  });
  it("keeps IPs and endpoints separate", () => {
    for (let i = 0; i < 3; i++) limitByIp(req("2.2.2.2"), "t2", 3, 60000);
    expect(limitByIp(req("2.2.2.2"), "t2", 3, 60000).ok).toBe(false);
    expect(limitByIp(req("3.3.3.3"), "t2", 3, 60000).ok).toBe(true);
    expect(limitByIp(req("2.2.2.2"), "other", 3, 60000).ok).toBe(true);
  });
  it("never blocks callers whose IP is unknown", () => {
    for (let i = 0; i < 10; i++) expect(limitByIp(req(), "t3", 1, 60000).ok).toBe(true);
  });
  it("resets after the window", () => {
    const spy = jest.spyOn(Date, "now");
    spy.mockReturnValue(1_000_000);
    for (let i = 0; i < 3; i++) limitByIp(req("4.4.4.4"), "t4", 2, 1000);
    expect(limitByIp(req("4.4.4.4"), "t4", 2, 1000).ok).toBe(false);
    spy.mockReturnValue(1_002_000);
    expect(limitByIp(req("4.4.4.4"), "t4", 2, 1000).ok).toBe(true);
    spy.mockRestore();
  });
});
