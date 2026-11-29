/** @jest-environment node */
import { POST } from "@/app/api/blood/reports/route";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth/user";

jest.mock("@/lib/prisma", () => ({
  prisma: {
    bloodRequest: { findUnique: jest.fn() },
    bloodDonor: { findUnique: jest.fn() },
    bloodReport: { count: jest.fn(), create: jest.fn() },
  },
}));
jest.mock("@/lib/auth/user", () => ({ getCurrentUser: jest.fn() }));

const db = prisma as any;
const call = (body: object) =>
  POST(new Request("http://x", { method: "POST", body: JSON.stringify(body) }));
const ok = { targetType: "REQUEST", targetId: "r1", reason: "FAKE", note: "no such patient" };

beforeEach(() => {
  jest.clearAllMocks();
  (getCurrentUser as jest.Mock).mockResolvedValue({ id: "me" });
  db.bloodRequest.findUnique.mockResolvedValue({ requesterId: "other" });
  db.bloodDonor.findUnique.mockResolvedValue({ userId: "other" });
  db.bloodReport.count.mockResolvedValue(0);
  db.bloodReport.create.mockReset();
  db.bloodReport.create.mockResolvedValue({ id: "rep1" });
});

describe("POST report", () => {
  it("401 logged out", async () => {
    (getCurrentUser as jest.Mock).mockResolvedValue(null);
    expect((await call(ok)).status).toBe(401);
  });
  it("400 on bad target or reason", async () => {
    expect((await call({ ...ok, targetType: "BANK" })).status).toBe(400);
    expect((await call({ ...ok, reason: "WHATEVER" })).status).toBe(400);
    expect((await call({ ...ok, targetId: "" })).status).toBe(400);
  });
  it("404 when target does not exist", async () => {
    db.bloodRequest.findUnique.mockResolvedValue(null);
    expect((await call(ok)).status).toBe(404);
  });
  it("400 when reporting your own request or donor profile", async () => {
    db.bloodRequest.findUnique.mockResolvedValue({ requesterId: "me" });
    expect((await call(ok)).status).toBe(400);
    db.bloodDonor.findUnique.mockResolvedValue({ userId: "me" });
    expect((await call({ ...ok, targetType: "DONOR", targetId: "d1" })).status).toBe(400);
  });
  it("429 over the daily cap", async () => {
    db.bloodReport.count.mockResolvedValue(10);
    expect((await call(ok)).status).toBe(429);
    expect(db.bloodReport.create).not.toHaveBeenCalled();
  });
  it("409 on a duplicate report", async () => {
    db.bloodReport.create.mockRejectedValue({ code: "P2002" });
    expect((await call(ok)).status).toBe(409);
  });
  it("201 stores the report with the reporter id", async () => {
    const res = await call(ok);
    expect(res.status).toBe(201);
    const d = db.bloodReport.create.mock.calls[0][0].data;
    expect(d).toMatchObject({ reporterId: "me", targetType: "REQUEST", targetId: "r1", reason: "FAKE" });
  });
});
