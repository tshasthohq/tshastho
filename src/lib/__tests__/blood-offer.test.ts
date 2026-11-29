/** @jest-environment node */
import { POST } from "@/app/api/blood-bank/requests/[id]/offer/route";
import { prisma } from "@/lib/prisma";
import { getBankContext } from "@/lib/blood-bank";

jest.mock("@/lib/prisma", () => ({
  prisma: {
    bloodRequest: { findUnique: jest.fn() },
    bloodBank: { findUnique: jest.fn() },
    bloodBag: { count: jest.fn() },
    bloodBankOffer: { findUnique: jest.fn(), upsert: jest.fn() },
    notification: { create: jest.fn() },
  },
}));
jest.mock("@/lib/blood-bank", () => ({ getBankContext: jest.fn(), logAction: jest.fn() }));

const db = prisma as any;
const call = (body: object = {}) =>
  POST(new Request("http://x", { method: "POST", body: JSON.stringify(body) }), {
    params: Promise.resolve({ id: "r1" }),
  } as any) as Promise<Response>;

beforeEach(() => {
  jest.clearAllMocks();
  (getBankContext as jest.Mock).mockResolvedValue({ bankId: "b1", userId: "u1" });
  db.bloodRequest.findUnique.mockResolvedValue({
    requesterId: "req", bloodGroup: "A_POS", units: 5, hospital: "H",
    district: "Dhaka", status: "OPEN", expiresAt: null,
  });
  db.bloodBank.findUnique.mockResolvedValue({ name: "B", phone: "017", district: "Dhaka" });
  db.bloodBag.count.mockResolvedValue(3);
  db.bloodBankOffer.findUnique.mockResolvedValue(null);
});

describe("POST bank offer", () => {
  it("passes through a non-bank error", async () => {
    (getBankContext as jest.Mock).mockResolvedValue({ error: new Response("no", { status: 403 }) });
    expect((await call()).status).toBe(403);
    expect(db.bloodBankOffer.upsert).not.toHaveBeenCalled();
  });

  it("rejects a request from another district", async () => {
    db.bloodBank.findUnique.mockResolvedValue({ name: "B", phone: "017", district: "Rajshahi" });
    expect((await call()).status).toBe(403);
  });

  it("rejects a closed request", async () => {
    db.bloodRequest.findUnique.mockResolvedValue({
      requesterId: "req", bloodGroup: "A_POS", units: 5, hospital: "H", district: "Dhaka", status: "FULFILLED", expiresAt: null,
    });
    expect((await call()).status).toBe(410);
  });

  it("rejects when no tested bags", async () => {
    db.bloodBag.count.mockResolvedValue(0);
    expect((await call({ units: 2 })).status).toBe(409);
  });

  it("clamps units to stock and excludes crossmatch-held bags", async () => {
    db.bloodBag.count.mockResolvedValue(2);
    const res = await call({ units: 10 });
    expect(res.status).toBe(200);
    expect(db.bloodBankOffer.upsert.mock.calls[0][0].create.units).toBe(2);
    expect(db.bloodBag.count.mock.calls[0][0].where.crossmatches).toBeDefined();
  });

  it("notifies once, not on an identical re-offer", async () => {
    db.bloodBag.count.mockResolvedValue(3);
    await call({ units: 2 });
    expect(db.notification.create).toHaveBeenCalledTimes(1);

    db.notification.create.mockClear();
    db.bloodBankOffer.findUnique.mockResolvedValue({
      status: "ACTIVE", holdUntil: new Date(Date.now() + 3600000), units: 2,
    });
    await call({ units: 2 });
    expect(db.notification.create).not.toHaveBeenCalled();
  });
});
