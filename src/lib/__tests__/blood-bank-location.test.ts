/** @jest-environment node */
import { PATCH } from "@/app/api/blood-bank/location/route";
import { prisma } from "@/lib/prisma";
import { getBankContext } from "@/lib/blood-bank";

jest.mock("@/lib/prisma", () => ({ prisma: { bloodBank: { findUnique: jest.fn(), update: jest.fn() } } }));
jest.mock("@/lib/blood-bank", () => ({ getBankContext: jest.fn() }));

const db = prisma as any;
const send = (b: any) => PATCH(new Request("http://x", { method: "PATCH", body: JSON.stringify(b) })) as Promise<Response>;

beforeEach(() => {
  jest.clearAllMocks();
  (getBankContext as jest.Mock).mockResolvedValue({ bankId: "b1", userId: "u1" });
  db.bloodBank.update.mockResolvedValue({});
});

describe("bank location", () => {
  it("403 for non-bank users", async () => {
    (getBankContext as jest.Mock).mockResolvedValue({ error: "no" });
    expect((await send({ lat: 23.8, lng: 90.4 })).status).toBe(403);
    expect(db.bloodBank.update).not.toHaveBeenCalled();
  });
  it("saves a valid Bangladesh location for the bank only", async () => {
    const j = await (await send({ lat: 23.81234567, lng: 90.41234567 })).json();
    expect(j.lat).toBe(23.81235);
    expect(db.bloodBank.update.mock.calls[0][0].where).toEqual({ id: "b1" });
  });
  it("rejects junk and outside Bangladesh", async () => {
    expect((await send({ lat: "x", lng: 90 })).status).toBe(400);
    expect((await send({ lat: 51.5, lng: -0.1 })).status).toBe(400);
    expect((await send({})).status).toBe(400);
    expect(db.bloodBank.update).not.toHaveBeenCalled();
  });
  it("can clear the location", async () => {
    expect((await send({ clear: true })).status).toBe(200);
    expect(db.bloodBank.update.mock.calls[0][0].data).toEqual({ lat: null, lng: null });
  });
});
