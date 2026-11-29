/** @jest-environment node */
import { PATCH } from "@/app/api/blood/requests/[id]/route";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth/user";

jest.mock("@/lib/prisma", () => ({
  prisma: {
    bloodRequest: { findUnique: jest.fn(), update: jest.fn() },
    bloodRequestResponse: { findMany: jest.fn() },
    bloodDonor: { findMany: jest.fn(), updateMany: jest.fn() },
    notification: { create: jest.fn(), createMany: jest.fn() },
    $transaction: jest.fn(async (ops: unknown[]) => ops),
  },
}));
jest.mock("@/lib/auth/user", () => ({ getCurrentUser: jest.fn() }));

const db = prisma as any;
const call = (status: string) =>
  PATCH(
    new Request("http://x/api/blood/requests/r1", { method: "PATCH", body: JSON.stringify({ status }) }),
    { params: Promise.resolve({ id: "r1" }) } as any,
  );

beforeEach(() => {
  jest.clearAllMocks();
  db.bloodRequest.findUnique.mockResolvedValue({ requesterId: "owner", status: "OPEN" });
  db.bloodRequestResponse.findMany.mockResolvedValue([{ donorId: "d1" }, { donorId: "d2" }]);
  db.bloodDonor.findMany.mockResolvedValue([{ userId: "u1" }, { userId: "u2" }]);
  (getCurrentUser as jest.Mock).mockResolvedValue({ id: "owner", role: "USER" });
});

describe("PATCH /api/blood/requests/[id]", () => {
  it("FULFILLED does not credit donors, but notifies accepted donors", async () => {
    const res = await call("FULFILLED");
    expect(res.status).toBe(200);
    expect(db.bloodDonor.updateMany).not.toHaveBeenCalled();
    const arg = db.notification.createMany.mock.calls[0][0];
    expect(arg.data).toHaveLength(2);
    expect(arg.data[0].userId).toBe("u1");
  });

  it("rejects a stranger with 403", async () => {
    (getCurrentUser as jest.Mock).mockResolvedValue({ id: "other", role: "USER" });
    expect((await call("FULFILLED")).status).toBe(403);
  });

  it("rejects an already closed request with 400", async () => {
    db.bloodRequest.findUnique.mockResolvedValue({ requesterId: "owner", status: "FULFILLED" });
    expect((await call("CANCELLED")).status).toBe(400);
  });

  it("admin cancel notifies the requester", async () => {
    (getCurrentUser as jest.Mock).mockResolvedValue({ id: "admin", role: "SUPER_ADMIN" });
    const res = await call("CANCELLED");
    expect(res.status).toBe(200);
    expect(db.notification.create.mock.calls[0][0].data.userId).toBe("owner");
  });

  it("owner cancelling own request sends no notification", async () => {
    await call("CANCELLED");
    expect(db.notification.create).not.toHaveBeenCalled();
  });
});
