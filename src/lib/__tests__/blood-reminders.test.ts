/** @jest-environment node */
import { POST } from "@/app/api/internal/blood/reminders/route";
import { prisma } from "@/lib/prisma";
import { sendPush } from "@/lib/push";

jest.mock("@/lib/prisma", () => ({
  prisma: {
    bloodDonor: { findMany: jest.fn() },
    notification: { findMany: jest.fn(), createMany: jest.fn() },
  },
}));
jest.mock("@/lib/push", () => ({ sendPush: jest.fn(async () => true) }));

const db = prisma as any;
const call = (secret?: string) =>
  POST(new Request("http://x", { method: "POST", headers: secret ? { "x-cron-secret": secret } : {} }));

beforeEach(() => {
  jest.clearAllMocks();
  process.env.CRON_SECRET = "s3cret";
  db.bloodDonor.findMany.mockResolvedValue([{ userId: "u1" }, { userId: "u2" }]);
  db.notification.findMany.mockResolvedValue([]);
});

describe("POST blood reminders cron", () => {
  it("401 without or with a wrong secret", async () => {
    expect((await call()).status).toBe(401);
    expect((await call("nope")).status).toBe(401);
    expect(db.bloodDonor.findMany).not.toHaveBeenCalled();
  });
  it("only asks for available donors in the eligibility bands", async () => {
    await call("s3cret");
    const where = db.bloodDonor.findMany.mock.calls[0][0].where;
    expect(where.isAvailable).toBe(true);
    expect(where.OR).toHaveLength(2);
    expect(where.OR[0].gender).toBe("FEMALE");
  });
  it("reminds new donors, creates notifications and pushes", async () => {
    const res = await call("s3cret");
    expect((await res.json()).reminded).toBe(2);
    expect(db.notification.createMany.mock.calls[0][0].data).toHaveLength(2);
    expect(db.notification.createMany.mock.calls[0][0].data[0].category).toBe("BLOOD_REMIND");
    expect(sendPush).toHaveBeenCalledTimes(2);
  });
  it("skips donors already reminded in the last 30 days", async () => {
    db.notification.findMany.mockResolvedValue([{ userId: "u1" }]);
    const res = await call("s3cret");
    expect((await res.json()).reminded).toBe(1);
    expect(db.notification.createMany.mock.calls[0][0].data[0].userId).toBe("u2");
  });
  it("does nothing when no donor is due", async () => {
    db.bloodDonor.findMany.mockResolvedValue([]);
    const res = await call("s3cret");
    expect((await res.json()).reminded).toBe(0);
    expect(db.notification.createMany).not.toHaveBeenCalled();
  });
});
