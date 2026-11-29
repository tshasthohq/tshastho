/** @jest-environment node */
import { GET } from "@/app/api/admin/blood/analytics/route";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth/guards";
import { NextResponse } from "next/server";

jest.mock("@/lib/auth/guards", () => ({ requireRole: jest.fn() }));
jest.mock("@/lib/prisma", () => ({
  prisma: {
    bloodRequest: { groupBy: jest.fn(), findMany: jest.fn() },
    bloodDonor: { count: jest.fn(), groupBy: jest.fn() },
    bloodRequestResponse: { groupBy: jest.fn() },
    bloodBank: { count: jest.fn() },
    bloodBankOffer: { count: jest.fn() },
    bloodCamp: { count: jest.fn() },
    bloodCampSignup: { count: jest.fn() },
    bloodReport: { count: jest.fn() },
    bloodRegularPlan: { count: jest.fn() },
  },
}));

const db = prisma as any;
beforeEach(() => {
  jest.clearAllMocks();
  (requireRole as jest.Mock).mockResolvedValue({ user: { id: "a1" } });
  db.bloodRequest.groupBy.mockImplementation(async (a: any) =>
    a.by[0] === "status" ? [{ status: "FULFILLED", _count: { _all: 3 } }, { status: "OPEN", _count: { _all: 1 } }]
    : a.by[0] === "bloodGroup" ? [{ bloodGroup: "A_POS", _count: { _all: 4 } }] : [{ component: "WHOLE_BLOOD", _count: { _all: 4 } }]);
  db.bloodRequest.findMany.mockResolvedValue([{ createdAt: new Date() }]);
  db.bloodDonor.count.mockResolvedValue(10);
  db.bloodDonor.groupBy.mockResolvedValue([{ bloodGroup: "A_POS", _count: { _all: 2 } }]);
  db.bloodRequestResponse.groupBy.mockResolvedValue([]);
  for (const k of ["bloodBank", "bloodBankOffer", "bloodCamp", "bloodCampSignup", "bloodReport", "bloodRegularPlan"]) db[k].count.mockResolvedValue(1);
});

describe("blood analytics", () => {
  it("blocks non-admins", async () => {
    (requireRole as jest.Mock).mockResolvedValue({ error: NextResponse.json({ error: "no" }, { status: 403 }) });
    expect(((await GET()) as Response).status).toBe(403);
    expect(db.bloodRequest.groupBy).not.toHaveBeenCalled();
  });
  it("computes fill rate, 30 day series and supply gap", async () => {
    const j = await ((await GET()) as Response).json();
    expect(j.requests.total30).toBe(4);
    expect(j.requests.fillRate).toBe(75);
    expect(j.requests.perDay).toHaveLength(30);
    expect(j.supplyGap[0]).toEqual({ group: "A_POS", open: 4, donors: 2 });
  });
});
