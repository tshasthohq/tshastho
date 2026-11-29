/** @jest-environment node */
import { GET } from "@/app/api/blood/camps/route";
import { POST, DELETE } from "@/app/api/blood/camps/[id]/signup/route";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth/user";

jest.mock("@/lib/prisma", () => ({
  prisma: {
    bloodCamp: { findMany: jest.fn(), findUnique: jest.fn() },
    bloodBank: { findMany: jest.fn() },
    bloodDonor: { findUnique: jest.fn() },
    bloodCampSignup: { findMany: jest.fn(), count: jest.fn(), findUnique: jest.fn(), create: jest.fn(), update: jest.fn() },
  },
}));
jest.mock("@/lib/auth/user", () => ({ getCurrentUser: jest.fn() }));

const db = prisma as any;
const ctx = { params: Promise.resolve({ id: "c1" }) } as any;
const join = () => POST(new Request("http://x", { method: "POST" }), ctx) as Promise<Response>;
const leave = () => DELETE(new Request("http://x", { method: "DELETE" }), ctx) as Promise<Response>;
const DAY = 86400000;

const donor = { id: "d1", gender: "MALE", lastDonationDate: null, isAvailable: true };
const camp = { status: "OPEN", startsAt: new Date(Date.now() + 10 * DAY), capacity: 2 };

beforeEach(() => {
  jest.clearAllMocks();
  (getCurrentUser as jest.Mock).mockResolvedValue({ id: "u1" });
  db.bloodDonor.findUnique.mockResolvedValue(donor);
  db.bloodCamp.findUnique.mockResolvedValue(camp);
  db.bloodCampSignup.findUnique.mockResolvedValue(null);
  db.bloodCampSignup.count.mockReset();
  db.bloodCampSignup.count.mockResolvedValueOnce(0).mockResolvedValueOnce(0);
  db.bloodCampSignup.create.mockReset();
  db.bloodCampSignup.create.mockResolvedValue({});
});

describe("GET camps", () => {
  it("lists open camps with spots left, bank and my booking", async () => {
    db.bloodCamp.findMany.mockResolvedValue([
      { id: "c1", bloodBankId: "b1", title: "Camp", venue: "V", district: "Dhaka", upazila: null, startsAt: new Date(), endsAt: new Date(), capacity: 10, note: null, _count: { signups: 4 } },
    ]);
    db.bloodBank.findMany.mockResolvedValue([{ id: "b1", name: "Bank", phone: "017" }]);
    db.bloodCampSignup.findMany.mockResolvedValue([{ campId: "c1", status: "BOOKED" }]);
    const j = await (await GET(new Request("http://x?district=Dhaka"))).json();
    expect(j.camps[0].spotsLeft).toBe(6);
    expect(j.camps[0].bank.name).toBe("Bank");
    expect(j.camps[0].mine).toBe("BOOKED");
    const where = db.bloodCamp.findMany.mock.calls[0][0].where;
    expect(where).toMatchObject({ status: "OPEN", district: "Dhaka" });
  });
  it("works logged out", async () => {
    (getCurrentUser as jest.Mock).mockResolvedValue(null);
    db.bloodCamp.findMany.mockResolvedValue([]);
    expect((await GET(new Request("http://x"))).status).toBe(200);
  });
});

describe("join camp", () => {
  it("401 logged out", async () => {
    (getCurrentUser as jest.Mock).mockResolvedValue(null);
    expect((await join()).status).toBe(401);
  });
  it("403 when not a donor", async () => {
    db.bloodDonor.findUnique.mockResolvedValue(null);
    expect((await join()).status).toBe(403);
  });
  it("404 unknown camp, 410 closed or started", async () => {
    db.bloodCamp.findUnique.mockResolvedValue(null);
    expect((await join()).status).toBe(404);
    db.bloodCamp.findUnique.mockResolvedValue({ ...camp, status: "CANCELLED" });
    expect((await join()).status).toBe(410);
    db.bloodCamp.findUnique.mockResolvedValue({ ...camp, startsAt: new Date(Date.now() - DAY) });
    expect((await join()).status).toBe(410);
  });
  it("409 when donor paused", async () => {
    db.bloodDonor.findUnique.mockResolvedValue({ ...donor, isAvailable: false });
    expect((await join()).status).toBe(409);
  });
  it("409 when not eligible by the camp date, but ok if eligible by then", async () => {
    db.bloodDonor.findUnique.mockResolvedValue({ ...donor, lastDonationDate: new Date(Date.now() - 5 * DAY) });
    expect((await join()).status).toBe(409);
    db.bloodCamp.findUnique.mockResolvedValue({ ...camp, startsAt: new Date(Date.now() + 100 * DAY) });
    expect((await join()).status).toBe(201);
  });
  it("409 when already joined", async () => {
    db.bloodCampSignup.findUnique.mockResolvedValue({ id: "s1", status: "BOOKED" });
    expect((await join()).status).toBe(409);
  });
  it("429 at 3 upcoming bookings", async () => {
    db.bloodCampSignup.count.mockReset();
    db.bloodCampSignup.count.mockResolvedValueOnce(3);
    expect((await join()).status).toBe(429);
  });
  it("409 when full", async () => {
    db.bloodCampSignup.count.mockReset();
    db.bloodCampSignup.count.mockResolvedValueOnce(0).mockResolvedValueOnce(2);
    expect((await join()).status).toBe(409);
    expect(db.bloodCampSignup.create).not.toHaveBeenCalled();
  });
  it("201 creates a booking", async () => {
    expect((await join()).status).toBe(201);
    expect(db.bloodCampSignup.create).toHaveBeenCalledWith({ data: { campId: "c1", donorId: "d1" } });
  });
  it("re-joining after cancel reuses the row", async () => {
    db.bloodCampSignup.findUnique.mockResolvedValue({ id: "s1", status: "CANCELLED" });
    expect((await join()).status).toBe(201);
    expect(db.bloodCampSignup.update).toHaveBeenCalledWith({ where: { id: "s1" }, data: { status: "BOOKED" } });
    expect(db.bloodCampSignup.create).not.toHaveBeenCalled();
  });
});

describe("leave camp", () => {
  it("404 without an active booking", async () => {
    expect((await leave()).status).toBe(404);
  });
  it("cancels a booked signup", async () => {
    db.bloodCampSignup.findUnique.mockResolvedValue({ id: "s1", status: "BOOKED" });
    expect((await leave()).status).toBe(200);
    expect(db.bloodCampSignup.update).toHaveBeenCalledWith({ where: { id: "s1" }, data: { status: "CANCELLED" } });
  });
  it("cannot cancel an attended signup", async () => {
    db.bloodCampSignup.findUnique.mockResolvedValue({ id: "s1", status: "ATTENDED" });
    expect((await leave()).status).toBe(404);
  });
});
