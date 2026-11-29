/** @jest-environment node */
import { POST } from "@/app/api/internal/blood/camp-reminders/route";
import { prisma } from "@/lib/prisma";

jest.mock("@/lib/prisma", () => ({
  prisma: {
    bloodCamp: { findMany: jest.fn() },
    bloodCampSignup: { findMany: jest.fn() },
    bloodDonor: { findMany: jest.fn() },
    notification: { findMany: jest.fn(), createMany: jest.fn() },
  },
}));
jest.mock("@/lib/push", () => ({ sendPush: jest.fn() }));

const db = prisma as any;
const call = (secret?: string) =>
  POST(new Request("http://x", { method: "POST", headers: secret ? { "x-cron-secret": secret } : {} })) as Promise<Response>;

beforeEach(() => {
  jest.clearAllMocks();
  process.env.CRON_SECRET = "s3";
  db.bloodCamp.findMany.mockResolvedValue([{ id: "c1", title: "Camp", venue: "Hall", startsAt: new Date(Date.now() + 3600000 * 20) }]);
  db.bloodCampSignup.findMany.mockResolvedValue([{ donorId: "d1" }, { donorId: "d2" }]);
  db.bloodDonor.findMany.mockResolvedValue([{ userId: "u1" }, { userId: "u2" }]);
  db.notification.findMany.mockResolvedValue([]);
});

describe("camp reminders", () => {
  it("401 without the secret", async () => {
    expect((await call()).status).toBe(401);
    expect((await call("wrong")).status).toBe(401);
    expect(db.bloodCamp.findMany).not.toHaveBeenCalled();
  });
  it("reminds booked donors once", async () => {
    const j = await (await call("s3")).json();
    expect(j.reminded).toBe(2);
    expect(db.notification.createMany.mock.calls[0][0].data).toHaveLength(2);
  });
  it("skips donors already reminded", async () => {
    db.notification.findMany.mockResolvedValue([{ userId: "u1" }]);
    const j = await (await call("s3")).json();
    expect(j.reminded).toBe(1);
    expect(db.notification.createMany.mock.calls[0][0].data[0].userId).toBe("u2");
  });
  it("does nothing when everyone was reminded or no camps", async () => {
    db.notification.findMany.mockResolvedValue([{ userId: "u1" }, { userId: "u2" }]);
    expect((await (await call("s3")).json()).reminded).toBe(0);
    db.bloodCamp.findMany.mockResolvedValue([]);
    expect((await (await call("s3")).json()).camps).toBe(0);
    expect(db.notification.createMany).not.toHaveBeenCalled();
  });
});
