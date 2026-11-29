/** @jest-environment node */
import { PATCH as mePatch } from "@/app/api/blood/me/route";
import { POST as donorPost } from "@/app/api/blood/donors/route";
import { PATCH as adminPatch } from "@/app/api/admin/blood/donors/[id]/route";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth/user";
import { requireRole } from "@/lib/auth/guards";
import { GROUPS } from "@/lib/bd-locations";

jest.mock("@/lib/prisma", () => ({
  prisma: {
    bloodDonor: { findUnique: jest.fn(), update: jest.fn(), upsert: jest.fn() },
    bloodRequest: { findMany: jest.fn() },
    notification: { create: jest.fn() },
  },
}));
jest.mock("@/lib/auth/user", () => ({ getCurrentUser: jest.fn() }));
jest.mock("@/lib/auth/guards", () => ({ requireRole: jest.fn() }));

const db = prisma as any;
const json = (b: any, m = "PATCH") => new Request("http://x", { method: m, body: JSON.stringify(b) });
const me = (b: any) => mePatch(json(b)) as Promise<Response>;
const reg = (b: any) => donorPost(json({ bloodGroup: GROUPS[0].v, division: "Dhaka", district: "Dhaka", gender: "MALE", ...b }, "POST")) as Promise<Response>;
const admin = (b: any) => adminPatch(json(b), { params: Promise.resolve({ id: "d1" }) } as any) as Promise<Response>;

beforeEach(() => {
  jest.clearAllMocks();
  (getCurrentUser as jest.Mock).mockResolvedValue({ id: "u1" });
  (requireRole as jest.Mock).mockResolvedValue({ user: { id: "a1" } });
  db.bloodDonor.update.mockResolvedValue({ isAvailable: true });
  db.bloodDonor.upsert.mockResolvedValue({ id: "d1" });
});

describe("suspended donors", () => {
  const donor = (s: boolean) => ({ id: "d1", gender: "MALE", lastDonationDate: null, suspended: s });

  it("cannot switch availability on or record a donation", async () => {
    db.bloodDonor.findUnique.mockResolvedValue(donor(true));
    expect((await me({ action: "toggle", isAvailable: true })).status).toBe(403);
    expect((await me({ action: "donated" })).status).toBe(403);
    expect(db.bloodDonor.update).not.toHaveBeenCalled();
  });
  it("can still switch availability off", async () => {
    db.bloodDonor.findUnique.mockResolvedValue(donor(true));
    expect((await me({ action: "toggle", isAvailable: false })).status).toBe(200);
  });
  it("normal donors are unaffected", async () => {
    db.bloodDonor.findUnique.mockResolvedValue(donor(false));
    expect((await me({ action: "toggle", isAvailable: true })).status).toBe(200);
  });
  it("re-registering cannot undo a suspension", async () => {
    db.bloodDonor.findUnique.mockResolvedValue({ bloodGroup: GROUPS[0].v, lastDonationDate: null, suspended: true });
    expect((await reg({ isAvailable: true })).status).toBe(200);
    expect(db.bloodDonor.upsert.mock.calls[0][0].update.isAvailable).toBe(false);
  });
});

describe("admin suspend", () => {
  it("is admin only", async () => {
    (requireRole as jest.Mock).mockResolvedValue({ error: new Response("no", { status: 403 }) });
    expect((await admin({ suspended: true })).status).toBe(403);
    expect(db.bloodDonor.update).not.toHaveBeenCalled();
  });
  it("suspends, forces unavailable and tells the donor", async () => {
    db.bloodDonor.findUnique.mockResolvedValue({ userId: "u9" });
    expect((await admin({ suspended: true, reason: "fake" })).status).toBe(200);
    expect(db.bloodDonor.update.mock.calls[0][0].data).toEqual({ suspended: true, suspendedReason: "fake", isAvailable: false });
    expect(db.notification.create.mock.calls[0][0].data.userId).toBe("u9");
  });
  it("reinstates without turning availability on", async () => {
    db.bloodDonor.findUnique.mockResolvedValue({ userId: "u9" });
    await admin({ suspended: false });
    expect(db.bloodDonor.update.mock.calls[0][0].data).toEqual({ suspended: false, suspendedReason: null });
  });
  it("validates input and unknown donors", async () => {
    expect((await admin({})).status).toBe(400);
    db.bloodDonor.findUnique.mockResolvedValue(null);
    expect((await admin({ suspended: true })).status).toBe(404);
  });
});
