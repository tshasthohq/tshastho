/** @jest-environment node */
import { POST } from "@/app/api/blood-bank/bags/route";
import { prisma } from "@/lib/prisma";
import { getBankContext } from "@/lib/blood-bank";

jest.mock("@/lib/prisma", () => ({
  prisma: {
    bloodBag: { create: jest.fn() },
    bloodDonor: { findFirst: jest.fn(), update: jest.fn() },
  },
}));
jest.mock("@/lib/blood-bank", () => ({
  getBankContext: jest.fn(),
  logAction: jest.fn(),
  expireOldBags: jest.fn(),
  COMPONENTS: ["WHOLE_BLOOD"],
  EXPIRY_DAYS: { WHOLE_BLOOD: 35 },
  DAY: 86400000,
}));

const db = prisma as any;
const call = (extra: object = {}) =>
  POST(
    new Request("http://x", {
      method: "POST",
      body: JSON.stringify({
        bagNumber: "BAG-001", bloodGroup: "A_POS", component: "WHOLE_BLOOD",
        donorPhone: "01711111111", ...extra,
      }),
    }),
  ) as Promise<Response>;

const donor = { id: "d1", bloodGroup: "A_POS", gender: "MALE", lastDonationDate: null };

beforeEach(() => {
  jest.clearAllMocks();
  (getBankContext as jest.Mock).mockResolvedValue({ bankId: "b1", userId: "u1" });
  db.bloodBag.create.mockResolvedValue({ id: "bag1", bagNumber: "BAG-001", expiresAt: new Date() });
  db.bloodDonor.findFirst.mockResolvedValue(donor);
});

describe("POST bag intake and donor link", () => {
  it("no donor phone: bag saved, no donor lookup", async () => {
    const res = await call({ donorPhone: "" });
    expect(res.status).toBe(201);
    expect(db.bloodDonor.findFirst).not.toHaveBeenCalled();
    expect(db.bloodDonor.update).not.toHaveBeenCalled();
  });
  it("matching eligible donor is credited", async () => {
    const res = await call();
    const j = await res.json();
    expect(res.status).toBe(201);
    expect(j.donorUpdated).toBe(true);
    const arg = db.bloodDonor.update.mock.calls[0][0];
    expect(arg.where.id).toBe("d1");
    expect(arg.data.totalDonations).toEqual({ increment: 1 });
  });
  it("phone is matched by last 10 digits", async () => {
    await call({ donorPhone: "+8801711111111" });
    expect(db.bloodDonor.findFirst.mock.calls[0][0].where.user.phone.endsWith).toBe("1711111111");
  });
  it("no matching donor: bag saved, nothing updated", async () => {
    db.bloodDonor.findFirst.mockResolvedValue(null);
    const res = await call();
    expect(res.status).toBe(201);
    expect(db.bloodDonor.update).not.toHaveBeenCalled();
  });
  it("blood group mismatch: bag saved, donor untouched, warning", async () => {
    db.bloodDonor.findFirst.mockResolvedValue({ ...donor, bloodGroup: "O_NEG" });
    const j = await (await call()).json();
    expect(j.donorUpdated).toBe(false);
    expect(j.donorNote).toMatch(/blood group/i);
    expect(db.bloodDonor.update).not.toHaveBeenCalled();
  });
  it("recently donated: bag saved, donor untouched, warning", async () => {
    db.bloodDonor.findFirst.mockResolvedValue({ ...donor, lastDonationDate: new Date() });
    const j = await (await call()).json();
    expect(j.donorUpdated).toBe(false);
    expect(j.donorNote).toMatch(/recently/i);
    expect(db.bloodDonor.update).not.toHaveBeenCalled();
  });
  it("backdated collection (5 days) does not touch donor", async () => {
    const old = new Date(Date.now() - 5 * 86400000).toISOString();
    const j = await (await call({ collectedAt: old })).json();
    expect(j.donorUpdated).toBe(false);
    expect(db.bloodDonor.update).not.toHaveBeenCalled();
  });
  it("duplicate bag number: 409 and no donor credit", async () => {
    db.bloodBag.create.mockRejectedValue({ code: "P2002" });
    const res = await call();
    expect(res.status).toBe(409);
    expect(db.bloodDonor.update).not.toHaveBeenCalled();
  });
});
