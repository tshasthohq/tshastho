/** @jest-environment node */
import { POST } from "@/app/api/blood/requests/route";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth/user";
import { GROUPS } from "@/lib/bd-locations";

jest.mock("@/lib/prisma", () => ({
  prisma: { bloodRequest: { count: jest.fn(), create: jest.fn() } },
}));
jest.mock("@/lib/auth/user", () => ({ getCurrentUser: jest.fn() }));
jest.mock("@/lib/blood-alerts", () => ({ alertDonors: jest.fn().mockResolvedValue(0) }));

const db = prisma as any;
const send = (extra: any = {}) =>
  POST(new Request("http://x", {
    method: "POST",
    body: JSON.stringify({
      bloodGroup: GROUPS[0].v, hospital: "Dhaka Medical", division: "Dhaka", district: "Dhaka",
      contactPhone: "01712345678", confirmGenuine: true, ...extra,
    }),
  })) as Promise<Response>;

beforeEach(() => {
  jest.clearAllMocks();
  (getCurrentUser as jest.Mock).mockResolvedValue({ id: "u1" });
  db.bloodRequest.count.mockResolvedValue(0);
  db.bloodRequest.create.mockResolvedValue({ id: "r1" });
});

describe("request component", () => {
  it("stores platelet and plasma", async () => {
    expect((await send({ component: "PLATELET" })).status).toBe(201);
    expect(db.bloodRequest.create.mock.calls[0][0].data.component).toBe("PLATELET");
    await send({ component: "PLASMA" });
    expect(db.bloodRequest.create.mock.calls[1][0].data.component).toBe("PLASMA");
  });
  it("falls back to whole blood for missing or junk values", async () => {
    await send();
    await send({ component: "HACK" });
    expect(db.bloodRequest.create.mock.calls[0][0].data.component).toBe("WHOLE_BLOOD");
    expect(db.bloodRequest.create.mock.calls[1][0].data.component).toBe("WHOLE_BLOOD");
  });
});
