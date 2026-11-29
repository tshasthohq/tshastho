/** @jest-environment node */
import { GET } from "@/app/api/admin/blood/reports/route";
import { PATCH } from "@/app/api/admin/blood/reports/[id]/route";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth/guards";

jest.mock("@/lib/prisma", () => ({
  prisma: {
    bloodReport: { findMany: jest.fn(), count: jest.fn(), groupBy: jest.fn(), findUnique: jest.fn(), update: jest.fn(), updateMany: jest.fn() },
    bloodRequest: { findMany: jest.fn(), findUnique: jest.fn(), update: jest.fn() },
    bloodDonor: { findMany: jest.fn(), updateMany: jest.fn() },
    notification: { create: jest.fn() },
  },
}));
jest.mock("@/lib/auth/guards", () => ({ requireRole: jest.fn() }));

const db = prisma as any;
const patch = (action: string) =>
  PATCH(new Request("http://x", { method: "PATCH", body: JSON.stringify({ action }) }), {
    params: Promise.resolve({ id: "rep1" }),
  } as any) as Promise<Response>;

const openReq = { id: "rep1", targetType: "REQUEST", targetId: "r1", status: "OPEN" };
const openDonor = { id: "rep1", targetType: "DONOR", targetId: "d1", status: "OPEN" };

beforeEach(() => {
  jest.clearAllMocks();
  (requireRole as jest.Mock).mockResolvedValue({ user: { id: "admin1" } });
  db.bloodReport.findUnique.mockResolvedValue(openReq);
  db.bloodRequest.findUnique.mockResolvedValue({ requesterId: "req", status: "OPEN" });
});

describe("admin reports GET", () => {
  it("passes through a role error", async () => {
    (requireRole as jest.Mock).mockResolvedValue({ error: new Response("no", { status: 403 }) });
    expect((await GET(new Request("http://x"))).status).toBe(403);
  });
  it("returns reports with target summary and open count", async () => {
    db.bloodReport.findMany.mockResolvedValue([{ id: "rep1", targetType: "REQUEST", targetId: "r1", reason: "FAKE" }]);
    db.bloodReport.count.mockResolvedValue(1);
    db.bloodRequest.findMany.mockResolvedValue([{ id: "r1", hospital: "H" }]);
    db.bloodReport.groupBy.mockResolvedValue([{ targetType: "REQUEST", targetId: "r1", _count: { _all: 3 } }]);
    const j = await (await GET(new Request("http://x"))).json();
    expect(j.reports[0].target.hospital).toBe("H");
    expect(j.reports[0].openCount).toBe(3);
  });
});

describe("admin reports PATCH", () => {
  it("400 invalid action", async () => expect((await patch("NUKE")).status).toBe(400));
  it("404 unknown report", async () => {
    db.bloodReport.findUnique.mockResolvedValue(null);
    expect((await patch("RESOLVE")).status).toBe(404);
  });
  it("409 already handled", async () => {
    db.bloodReport.findUnique.mockResolvedValue({ ...openReq, status: "RESOLVED" });
    expect((await patch("RESOLVE")).status).toBe(409);
  });
  it("400 when the action does not fit the target type", async () => {
    expect((await patch("PAUSE_DONOR")).status).toBe(400);
    db.bloodReport.findUnique.mockResolvedValue(openDonor);
    expect((await patch("CANCEL_REQUEST")).status).toBe(400);
  });
  it("CANCEL_REQUEST cancels, notifies the requester, resolves all open reports", async () => {
    expect((await patch("CANCEL_REQUEST")).status).toBe(200);
    expect(db.bloodRequest.update).toHaveBeenCalledWith({ where: { id: "r1" }, data: { status: "CANCELLED" } });
    expect(db.notification.create.mock.calls[0][0].data.userId).toBe("req");
    const w = db.bloodReport.updateMany.mock.calls[0][0];
    expect(w.where).toMatchObject({ targetType: "REQUEST", targetId: "r1", status: "OPEN" });
    expect(w.data.status).toBe("RESOLVED");
  });
  it("does not re-cancel a request that is already closed", async () => {
    db.bloodRequest.findUnique.mockResolvedValue({ requesterId: "req", status: "FULFILLED" });
    await patch("CANCEL_REQUEST");
    expect(db.bloodRequest.update).not.toHaveBeenCalled();
    expect(db.notification.create).not.toHaveBeenCalled();
  });
  it("PAUSE_DONOR pauses the donor", async () => {
    db.bloodReport.findUnique.mockResolvedValue(openDonor);
    expect((await patch("PAUSE_DONOR")).status).toBe(200);
    expect(db.bloodDonor.updateMany).toHaveBeenCalledWith({ where: { id: "d1" }, data: { isAvailable: false, suspended: true, suspendedReason: "Admin moderation" } });
  });
  it("DISMISS only closes this one report", async () => {
    expect((await patch("DISMISS")).status).toBe(200);
    expect(db.bloodReport.update.mock.calls[0][0].data.status).toBe("DISMISSED");
    expect(db.bloodReport.updateMany).not.toHaveBeenCalled();
  });
});
