/** @jest-environment node */
import { GET, PATCH } from "@/app/api/admin/blood/donors/route";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth/guards";

jest.mock("@/lib/prisma", () => ({ prisma: { bloodDonor: { findMany: jest.fn(), updateMany: jest.fn() } } }));
jest.mock("@/lib/auth/guards", () => ({ requireRole: jest.fn() }));

const db = prisma as any;
const list = (q = "") => GET(new Request(`http://x/api/admin/blood/donors${q}`)) as Promise<Response>;
const verify = (b: any) => PATCH(new Request("http://x", { method: "PATCH", body: JSON.stringify(b) })) as Promise<Response>;

beforeEach(() => {
  jest.clearAllMocks();
  (requireRole as jest.Mock).mockResolvedValue({ user: { id: "a1" } });
  db.bloodDonor.findMany.mockResolvedValue([]);
  db.bloodDonor.updateMany.mockResolvedValue({ count: 1 });
});

describe("admin donors", () => {
  it("is admin only", async () => {
    (requireRole as jest.Mock).mockResolvedValue({ error: new Response("no", { status: 403 }) });
    expect((await list()).status).toBe(403);
    expect((await verify({ donorId: "d1", verified: true })).status).toBe(403);
    expect(db.bloodDonor.findMany).not.toHaveBeenCalled();
  });
  it("filters by status", async () => {
    await list("?status=verified");
    expect(db.bloodDonor.findMany.mock.calls[0][0].where).toEqual({ verified: true });
    await list("?status=all");
    expect(db.bloodDonor.findMany.mock.calls[1][0].where).toEqual({});
    await list();
    expect(db.bloodDonor.findMany.mock.calls[2][0].where).toEqual({ verified: false });
  });
  it("verifies a donor and validates input", async () => {
    expect((await verify({ donorId: "d1", verified: true })).status).toBe(200);
    expect((await verify({ donorId: "d1" })).status).toBe(400);
    db.bloodDonor.updateMany.mockResolvedValue({ count: 0 });
    expect((await verify({ donorId: "zz", verified: true })).status).toBe(404);
  });
});
