/** @jest-environment node */
import { POST as createPlan, GET as listPlans } from "@/app/api/blood/plans/route";
import { DELETE as stopPlan } from "@/app/api/blood/plans/[id]/route";
import { POST as cron } from "@/app/api/internal/blood/plan-reminders/route";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth/user";
import { GROUPS } from "@/lib/bd-locations";

jest.mock("@/lib/prisma", () => ({
  prisma: {
    bloodRegularPlan: { findMany: jest.fn(), count: jest.fn(), create: jest.fn(), updateMany: jest.fn() },
    notification: { findFirst: jest.fn(), create: jest.fn() },
  },
}));
jest.mock("@/lib/auth/user", () => ({ getCurrentUser: jest.fn() }));
jest.mock("@/lib/push", () => ({ sendPush: jest.fn() }));

const db = prisma as any;
const DAY = 86400000;
const body = (o: any = {}) => ({
  patientName: "Rahim", bloodGroup: GROUPS[0].v, component: "WHOLE_BLOOD", units: 1, hospital: "Dhaka Medical",
  division: "Dhaka", district: "Dhaka", contactPhone: "01712345678", intervalDays: 21,
  nextDueAt: new Date(Date.now() + 5 * DAY).toISOString(), confirmGenuine: true, ...o,
});
const make = (o?: any) => createPlan(new Request("http://x", { method: "POST", body: JSON.stringify(body(o)) })) as Promise<Response>;
const stop = () => stopPlan(new Request("http://x", { method: "DELETE" }), { params: Promise.resolve({ id: "p1" }) } as any) as Promise<Response>;
const run = (s?: string) => cron(new Request("http://x", { method: "POST", headers: s ? { "x-cron-secret": s } : {} })) as Promise<Response>;

beforeEach(() => {
  jest.clearAllMocks();
  process.env.CRON_SECRET = "s3";
  (getCurrentUser as jest.Mock).mockResolvedValue({ id: "u1" });
  db.bloodRegularPlan.count.mockResolvedValue(0);
  db.bloodRegularPlan.create.mockResolvedValue({ id: "p1" });
  db.bloodRegularPlan.updateMany.mockResolvedValue({ count: 1 });
  db.bloodRegularPlan.findMany.mockResolvedValue([]);
  db.notification.findFirst.mockResolvedValue(null);
});

describe("plans api", () => {
  it("401 logged out", async () => {
    (getCurrentUser as jest.Mock).mockResolvedValue(null);
    expect((await make()).status).toBe(401);
    expect((await listPlans()).status).toBe(401);
  });
  it("creates a plan owned by the user", async () => {
    expect((await make()).status).toBe(201);
    expect(db.bloodRegularPlan.create.mock.calls[0][0].data.requesterId).toBe("u1");
  });
  it("rejects bad input", async () => {
    expect((await make({ intervalDays: 3 })).status).toBe(400);
    expect((await make({ intervalDays: 90 })).status).toBe(400);
    expect((await make({ confirmGenuine: false })).status).toBe(400);
    expect((await make({ contactPhone: "123" })).status).toBe(400);
    expect((await make({ patientName: "" })).status).toBe(400);
    expect((await make({ nextDueAt: new Date(Date.now() - 10 * DAY).toISOString() })).status).toBe(400);
    expect((await make({ nextDueAt: new Date(Date.now() + 200 * DAY).toISOString() })).status).toBe(400);
    expect(db.bloodRegularPlan.create).not.toHaveBeenCalled();
  });
  it("429 at 2 active plans", async () => {
    db.bloodRegularPlan.count.mockResolvedValue(2);
    expect((await make()).status).toBe(429);
  });
  it("stop is owner-only", async () => {
    expect((await stop()).status).toBe(200);
    expect(db.bloodRegularPlan.updateMany.mock.calls[0][0].where).toMatchObject({ id: "p1", requesterId: "u1" });
    db.bloodRegularPlan.updateMany.mockResolvedValue({ count: 0 });
    expect((await stop()).status).toBe(404);
  });
});

describe("plan reminders", () => {
  const plan = { id: "p1", requesterId: "u1", patientName: "Rahim", nextDueAt: new Date(Date.now() + 2 * DAY) };
  it("401 without secret", async () => {
    expect((await run()).status).toBe(401);
  });
  it("reminds once, skips if recently reminded", async () => {
    db.bloodRegularPlan.findMany.mockResolvedValue([plan]);
    expect((await (await run("s3")).json()).reminded).toBe(1);
    expect(db.notification.create).toHaveBeenCalledTimes(1);
    db.notification.findFirst.mockResolvedValue({ id: "n1" });
    expect((await (await run("s3")).json()).reminded).toBe(0);
    expect(db.notification.create).toHaveBeenCalledTimes(1);
  });
  it("switches off stale plans", async () => {
    db.bloodRegularPlan.updateMany.mockResolvedValue({ count: 3 });
    expect((await (await run("s3")).json()).expired).toBe(3);
  });
});
