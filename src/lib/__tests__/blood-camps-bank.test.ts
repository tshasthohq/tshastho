/** @jest-environment node */
import { POST as create } from "@/app/api/blood-bank/camps/route";
import { PATCH } from "@/app/api/blood-bank/camps/[id]/route";
import { POST as attend } from "@/app/api/blood-bank/camps/[id]/attend/route";
import { prisma } from "@/lib/prisma";
import { getBankContext } from "@/lib/blood-bank";

jest.mock("@/lib/prisma", () => ({
  prisma: {
    bloodBank: { findUnique: jest.fn() },
    bloodCamp: { findUnique: jest.fn(), findMany: jest.fn(), count: jest.fn(), create: jest.fn(), updateMany: jest.fn() },
    bloodCampSignup: { findUnique: jest.fn(), findMany: jest.fn(), updateMany: jest.fn() },
    bloodDonor: { findUnique: jest.fn(), findMany: jest.fn(), update: jest.fn() },
    notification: { createMany: jest.fn() },
  },
}));
jest.mock("@/lib/blood-bank", () => ({ getBankContext: jest.fn() }));

const db = prisma as any;
const DAY = 86400000;
const ctx = { params: Promise.resolve({ id: "c1" }) } as any;
const req = (body: any) => new Request("http://x", { method: "POST", body: JSON.stringify(body) });
const mk = (over: any = {}) => ({
  title: "Camp", venue: "Town Hall", startsAt: new Date(Date.now() + 5 * DAY).toISOString(),
  endsAt: new Date(Date.now() + 5 * DAY + 4 * 3600000).toISOString(), capacity: 30, district: "Hacked", ...over,
});
const doCreate = (o?: any) => create(req(mk(o))) as Promise<Response>;
const doPatch = (action: string) => PATCH(req({ action }), ctx) as Promise<Response>;
const doAttend = (signupId = "s1") => attend(req({ signupId }), ctx) as Promise<Response>;

beforeEach(() => {
  jest.clearAllMocks();
  (getBankContext as jest.Mock).mockResolvedValue({ bankId: "b1", userId: "u1" });
  db.bloodBank.findUnique.mockResolvedValue({ district: "Dhaka" });
  db.bloodCamp.count.mockResolvedValue(0);
  db.bloodCamp.create.mockResolvedValue({ id: "c1" });
});

describe("create camp", () => {
  it("403 when not an approved bank", async () => {
    (getBankContext as jest.Mock).mockResolvedValue({ error: "nope" });
    expect((await doCreate()).status).toBe(403);
  });
  it("creates and forces the bank's own district", async () => {
    expect((await doCreate()).status).toBe(201);
    const d = db.bloodCamp.create.mock.calls[0][0].data;
    expect(d.district).toBe("Dhaka");
    expect(d.bloodBankId).toBe("b1");
  });
  it("rejects bad input", async () => {
    expect((await doCreate({ title: "ab" })).status).toBe(400);
    expect((await doCreate({ startsAt: new Date(Date.now() - DAY).toISOString() })).status).toBe(400);
    expect((await doCreate({ endsAt: new Date(Date.now() + 4 * DAY).toISOString() })).status).toBe(400);
    expect((await doCreate({ endsAt: new Date(Date.now() + 6 * DAY).toISOString() })).status).toBe(400);
    expect((await doCreate({ capacity: 0 })).status).toBe(400);
    expect((await doCreate({ startsAt: new Date(Date.now() + 200 * DAY).toISOString() })).status).toBe(400);
    expect(db.bloodCamp.create).not.toHaveBeenCalled();
  });
  it("429 at 10 upcoming camps", async () => {
    db.bloodCamp.count.mockResolvedValue(10);
    expect((await doCreate()).status).toBe(429);
  });
});

describe("cancel / done", () => {
  beforeEach(() => {
    db.bloodCamp.findUnique.mockResolvedValue({ bloodBankId: "b1", title: "Camp", startsAt: new Date(Date.now() + DAY) });
    db.bloodCamp.updateMany.mockResolvedValue({ count: 1 });
  });
  it("404 for another bank's camp", async () => {
    db.bloodCamp.findUnique.mockResolvedValue({ bloodBankId: "other", title: "x", startsAt: new Date() });
    expect((await doPatch("CANCEL")).status).toBe(404);
  });
  it("cancel notifies booked donors", async () => {
    db.bloodCampSignup.findMany.mockResolvedValue([{ donorId: "d1" }, { donorId: "d2" }]);
    db.bloodDonor.findMany.mockResolvedValue([{ userId: "u1" }, { userId: "u2" }]);
    const j = await (await doPatch("CANCEL")).json();
    expect(j.notified).toBe(2);
    expect(db.notification.createMany.mock.calls[0][0].data).toHaveLength(2);
  });
  it("cancel 409 when not open", async () => {
    db.bloodCamp.updateMany.mockResolvedValue({ count: 0 });
    expect((await doPatch("CANCEL")).status).toBe(409);
    expect(db.notification.createMany).not.toHaveBeenCalled();
  });
  it("done only after start", async () => {
    expect((await doPatch("DONE")).status).toBe(409);
    db.bloodCamp.findUnique.mockResolvedValue({ bloodBankId: "b1", title: "x", startsAt: new Date(Date.now() - DAY) });
    expect((await doPatch("DONE")).status).toBe(200);
  });
  it("400 invalid action", async () => {
    expect((await doPatch("FOO")).status).toBe(400);
  });
});

describe("attendance", () => {
  beforeEach(() => {
    db.bloodCamp.findUnique.mockResolvedValue({
      bloodBankId: "b1", status: "OPEN", startsAt: new Date(Date.now() - 3600000), endsAt: new Date(Date.now() + 3600000),
    });
    db.bloodCampSignup.findUnique.mockResolvedValue({ id: "s1", campId: "c1", donorId: "d1" });
    db.bloodCampSignup.updateMany.mockReset();
    db.bloodCampSignup.updateMany.mockResolvedValue({ count: 1 });
    db.bloodDonor.findUnique.mockResolvedValue({ id: "d1", gender: "MALE", lastDonationDate: null });
  });
  it("409 before the camp starts", async () => {
    db.bloodCamp.findUnique.mockResolvedValue({ bloodBankId: "b1", status: "OPEN", startsAt: new Date(Date.now() + DAY), endsAt: new Date(Date.now() + 2 * DAY) });
    expect((await doAttend()).status).toBe(409);
  });
  it("409 after the window closes", async () => {
    db.bloodCamp.findUnique.mockResolvedValue({ bloodBankId: "b1", status: "OPEN", startsAt: new Date(Date.now() - 5 * DAY), endsAt: new Date(Date.now() - 3 * DAY) });
    expect((await doAttend()).status).toBe(409);
  });
  it("404 when signup belongs to another camp", async () => {
    db.bloodCampSignup.findUnique.mockResolvedValue({ id: "s1", campId: "zzz", donorId: "d1" });
    expect((await doAttend()).status).toBe(404);
  });
  it("credits an eligible donor once", async () => {
    const j = await (await doAttend()).json();
    expect(j.donorUpdated).toBe(true);
    expect(db.bloodDonor.update.mock.calls[0][0].data.totalDonations).toEqual({ increment: 1 });
  });
  it("double mark gives 409 and no second credit", async () => {
    db.bloodCampSignup.updateMany.mockResolvedValue({ count: 0 });
    expect((await doAttend()).status).toBe(409);
    expect(db.bloodDonor.update).not.toHaveBeenCalled();
  });
  it("ineligible donor: attended but not credited", async () => {
    db.bloodDonor.findUnique.mockResolvedValue({ id: "d1", gender: "MALE", lastDonationDate: new Date(Date.now() - 5 * DAY) });
    const j = await (await doAttend()).json();
    expect(j.donorUpdated).toBe(false);
    expect(j.donorNote).toMatch(/not eligible/);
    expect(db.bloodDonor.update).not.toHaveBeenCalled();
  });
});
