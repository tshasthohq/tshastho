/** @jest-environment node */
import { POST } from "@/app/api/internal/blood/request-followups/route";
import { prisma } from "@/lib/prisma";

jest.mock("@/lib/prisma", () => ({
  prisma: {
    bloodRequest: { findMany: jest.fn() },
    notification: { findFirst: jest.fn(), create: jest.fn() },
  },
}));
jest.mock("@/lib/push", () => ({ sendPush: jest.fn() }));

const db = prisma as any;
const run = (s?: string) =>
  POST(new Request("http://x", { method: "POST", headers: s ? { "x-cron-secret": s } : {} })) as Promise<Response>;

beforeEach(() => {
  jest.clearAllMocks();
  process.env.CRON_SECRET = "s3";
  db.bloodRequest.findMany.mockResolvedValue([{ id: "r1", requesterId: "u1", hospital: "DMC" }]);
  db.notification.findFirst.mockResolvedValue(null);
});

describe("request follow-ups", () => {
  it("401 without the secret", async () => {
    expect((await run()).status).toBe(401);
    expect(db.bloodRequest.findMany).not.toHaveBeenCalled();
  });
  it("only looks at open or matched requests", async () => {
    await run("s3");
    expect(db.bloodRequest.findMany.mock.calls[0][0].where.status).toEqual({ in: ["OPEN", "MATCHED"] });
  });
  it("reminds once per request", async () => {
    expect((await (await run("s3")).json()).reminded).toBe(1);
    expect(db.notification.create.mock.calls[0][0].data.link).toBe("/blood-bank/me?followup=r1");
    db.notification.findFirst.mockResolvedValue({ id: "n1" });
    expect((await (await run("s3")).json()).reminded).toBe(0);
    expect(db.notification.create).toHaveBeenCalledTimes(1);
  });
});
