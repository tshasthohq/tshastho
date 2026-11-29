/** @jest-environment node */
import { POST } from "@/app/api/blood/requests/[id]/ask-donor/route";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth/user";

jest.mock("@/lib/prisma", () => ({
  prisma: {
    bloodRequest: { findUnique: jest.fn() },
    bloodDonor: { findUnique: jest.fn() },
    notification: { findFirst: jest.fn(), count: jest.fn(), create: jest.fn() },
  },
}));
jest.mock("@/lib/auth/user", () => ({ getCurrentUser: jest.fn() }));
jest.mock("@/lib/push", () => ({ sendPush: jest.fn(async () => true) }));

const db = prisma as any;
const call = (body: object = { donorId: "d1" }) =>
  POST(new Request("http://x", { method: "POST", body: JSON.stringify(body) }), {
    params: Promise.resolve({ id: "r1" }),
  } as any) as Promise<Response>;

const request = { requesterId: "me", status: "OPEN", bloodGroup: "A_POS", units: 2, hospital: "H", district: "Dhaka", urgency: "TODAY", expiresAt: null };
const donor = { userId: "du", bloodGroup: "A_POS", gender: "MALE", lastDonationDate: null, isAvailable: true };

beforeEach(() => {
  jest.clearAllMocks();
  (getCurrentUser as jest.Mock).mockResolvedValue({ id: "me" });
  db.bloodRequest.findUnique.mockResolvedValue(request);
  db.bloodDonor.findUnique.mockResolvedValue(donor);
  db.notification.findFirst.mockResolvedValue(null);
  db.notification.count.mockResolvedValue(0);
});

describe("POST ask-donor", () => {
  it("401 logged out", async () => {
    (getCurrentUser as jest.Mock).mockResolvedValue(null);
    expect((await call()).status).toBe(401);
  });
  it("400 without donorId", async () => {
    expect((await call({})).status).toBe(400);
  });
  it("403 when not the request owner", async () => {
    db.bloodRequest.findUnique.mockResolvedValue({ ...request, requesterId: "other" });
    expect((await call()).status).toBe(403);
  });
  it("410 when request closed", async () => {
    db.bloodRequest.findUnique.mockResolvedValue({ ...request, status: "FULFILLED" });
    expect((await call()).status).toBe(410);
  });
  it("404 unknown donor", async () => {
    db.bloodDonor.findUnique.mockResolvedValue(null);
    expect((await call()).status).toBe(404);
  });
  it("400 on self-ask", async () => {
    db.bloodDonor.findUnique.mockResolvedValue({ ...donor, userId: "me" });
    expect((await call()).status).toBe(400);
  });
  it("400 on blood group mismatch", async () => {
    db.bloodDonor.findUnique.mockResolvedValue({ ...donor, bloodGroup: "O_NEG" });
    expect((await call()).status).toBe(400);
  });
  it("409 when donor recently donated", async () => {
    db.bloodDonor.findUnique.mockResolvedValue({ ...donor, lastDonationDate: new Date() });
    expect((await call()).status).toBe(409);
  });
  it("409 when already asked", async () => {
    db.notification.findFirst.mockResolvedValue({ id: "n1" });
    expect((await call()).status).toBe(409);
    expect(db.notification.create).not.toHaveBeenCalled();
  });
  it("429 after 5 asks on one request", async () => {
    db.notification.count.mockResolvedValue(5);
    expect((await call()).status).toBe(429);
  });
  it("200 sends an in-app alert without any phone number", async () => {
    const res = await call();
    expect(res.status).toBe(200);
    const data = db.notification.create.mock.calls[0][0].data;
    expect(data.userId).toBe("du");
    expect(data.category).toBe("BLOOD_ASK");
    expect(JSON.stringify(data)).not.toMatch(/01\d{9}/);
  });
});
