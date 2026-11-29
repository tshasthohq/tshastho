/** @jest-environment node */
import { POST } from "@/app/api/blood/requests/[id]/respond/route";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth/user";

jest.mock("@/lib/prisma", () => ({
  prisma: {
    bloodDonor: { findUnique: jest.fn() },
    bloodRequest: { findUnique: jest.fn(), update: jest.fn() },
    bloodRequestResponse: { count: jest.fn(), upsert: jest.fn() },
  },
}));
jest.mock("@/lib/auth/user", () => ({ getCurrentUser: jest.fn() }));

const db = prisma as any;
const call = () =>
  POST(new Request("http://x", { method: "POST" }), { params: Promise.resolve({ id: "r1" }) } as any);

const donor = { id: "d1", bloodGroup: "A_POS", gender: "MALE", lastDonationDate: null, isAvailable: true };
const request = {
  id: "r1", status: "OPEN", bloodGroup: "A_POS", units: 2, contactPhone: "01711111111",
  hospital: "H", expiresAt: null, requesterId: "req",
};

beforeEach(() => {
  jest.clearAllMocks();
  (getCurrentUser as jest.Mock).mockResolvedValue({ id: "u1" });
  db.bloodDonor.findUnique.mockResolvedValue(donor);
  db.bloodRequest.findUnique.mockResolvedValue(request);
  db.bloodRequestResponse.count.mockResolvedValueOnce(0).mockResolvedValueOnce(1);
});

describe("POST respond", () => {
  it("401 when logged out", async () => {
    (getCurrentUser as jest.Mock).mockResolvedValue(null);
    expect((await call()).status).toBe(401);
  });
  it("403 when not a donor", async () => {
    db.bloodDonor.findUnique.mockResolvedValue(null);
    expect((await call()).status).toBe(403);
  });
  it("400 on own request", async () => {
    db.bloodRequest.findUnique.mockResolvedValue({ ...request, requesterId: "u1" });
    expect((await call()).status).toBe(400);
  });
  it("410 when request closed", async () => {
    db.bloodRequest.findUnique.mockResolvedValue({ ...request, status: "FULFILLED" });
    expect((await call()).status).toBe(410);
  });
  it("400 on blood group mismatch", async () => {
    db.bloodDonor.findUnique.mockResolvedValue({ ...donor, bloodGroup: "O_NEG" });
    expect((await call()).status).toBe(400);
  });
  it("400 when donated recently", async () => {
    db.bloodDonor.findUnique.mockResolvedValue({ ...donor, lastDonationDate: new Date() });
    expect((await call()).status).toBe(400);
  });
  it("400 when paused", async () => {
    db.bloodDonor.findUnique.mockResolvedValue({ ...donor, isAvailable: false });
    expect((await call()).status).toBe(400);
  });
  it("429 at 3 active commitments and does not save", async () => {
    db.bloodRequestResponse.count.mockReset().mockResolvedValueOnce(3);
    expect((await call()).status).toBe(429);
    expect(db.bloodRequestResponse.upsert).not.toHaveBeenCalled();
  });
  it("200 returns contact phone, stays OPEN until units filled", async () => {
    const res = await call();
    expect(res.status).toBe(200);
    expect((await res.json()).contactPhone).toBe("01711111111");
    expect(db.bloodRequest.update).not.toHaveBeenCalled();
  });
  it("marks MATCHED once accepted donors reach units", async () => {
    db.bloodRequest.findUnique.mockResolvedValue({ ...request, units: 1 });
    await call();
    expect(db.bloodRequest.update).toHaveBeenCalledWith({ where: { id: "r1" }, data: { status: "MATCHED" } });
  });
});
