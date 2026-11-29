/** @jest-environment node */
import { GET, DELETE } from "@/app/api/blood/donor-data/route";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth/user";

jest.mock("@/lib/prisma", () => ({
  prisma: {
    bloodDonor: { findUnique: jest.fn(), delete: jest.fn() },
    bloodRequestResponse: { findMany: jest.fn() },
    bloodCampSignup: { findMany: jest.fn(), deleteMany: jest.fn() },
    $transaction: jest.fn(async (ops: any) => ops),
  },
}));
jest.mock("@/lib/auth/user", () => ({ getCurrentUser: jest.fn() }));

const db = prisma as any;
const del = (body: any) => DELETE(new Request("http://x", { method: "DELETE", body: JSON.stringify(body) })) as Promise<Response>;

beforeEach(() => {
  jest.clearAllMocks();
  (getCurrentUser as jest.Mock).mockResolvedValue({ id: "u1" });
  db.bloodDonor.findUnique.mockResolvedValue({ id: "d1" });
  db.bloodRequestResponse.findMany.mockResolvedValue([]);
  db.bloodCampSignup.findMany.mockResolvedValue([]);
});

describe("donor data", () => {
  it("401 logged out", async () => {
    (getCurrentUser as jest.Mock).mockResolvedValue(null);
    expect((await GET() as Response).status).toBe(401);
    expect((await del({ confirm: "DELETE" })).status).toBe(401);
  });
  it("exports as a download", async () => {
    const r = (await GET()) as Response;
    expect(r.status).toBe(200);
    expect(r.headers.get("Content-Disposition")).toMatch(/attachment/);
    expect((await r.json()).donor.id).toBe("d1");
  });
  it("404 export when no profile", async () => {
    db.bloodDonor.findUnique.mockResolvedValue(null);
    expect(((await GET()) as Response).status).toBe(404);
  });
  it("delete needs the exact confirmation", async () => {
    expect((await del({ confirm: "delete" })).status).toBe(400);
    expect((await del({})).status).toBe(400);
    expect(db.bloodDonor.delete).not.toHaveBeenCalled();
  });
  it("deletes only this donor and their bookings", async () => {
    expect((await del({ confirm: "DELETE" })).status).toBe(200);
    expect(db.bloodCampSignup.deleteMany).toHaveBeenCalledWith({ where: { donorId: "d1" } });
    expect(db.bloodDonor.delete).toHaveBeenCalledWith({ where: { id: "d1" } });
  });
  it("409 when other records still block deletion", async () => {
    db.$transaction.mockRejectedValueOnce({ code: "P2003" });
    expect((await del({ confirm: "DELETE" })).status).toBe(409);
  });
});
