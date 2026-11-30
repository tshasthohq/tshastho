import crypto from "crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export function clientInfo(req?: Request) {
  const h = req?.headers;
  const ip = (h?.get("x-forwarded-for") || "").split(",")[0].trim() || h?.get("x-real-ip") || null;
  const ua = h?.get("user-agent")?.slice(0, 300) || null;
  return { ip, ua };
}

export async function diagIdForUser(userId: string): Promise<string | null> {
  const own = await prisma.diagnostic.findUnique({ where: { userId }, select: { id: true } });
  if (own) return own.id;
  const st = await prisma.diagnosticStaff.findFirst({ where: { userId }, select: { diagnosticId: true } });
  return st?.diagnosticId || null;
}

// Never throws: security logging must not break login/logout.
export async function logSecurity(userId: string, type: string, req?: Request, note?: string) {
  try {
    const did = await diagIdForUser(userId);
    if (!did) return;
    const { ip, ua } = clientInfo(req);
    await prisma.diagnosticSecurityEvent.create({
      data: { diagnosticId: did, userId, type, ip, userAgent: ua, note: note || null },
    });
  } catch {}
}

const PIN_RE = /^\d{4,8}$/;
const MAX_FAIL = 5;
const LOCK_MIN = 15;

function hashPin(pin: string, salt: string) {
  return crypto.scryptSync(pin, salt, 32).toString("hex");
}

export async function pinIsSet(did: string, userId: string) {
  const r = await prisma.diagnosticHrPin.findUnique({
    where: { diagnosticId_userId: { diagnosticId: did, userId } },
    select: { id: true },
  } as any).catch(() => null);
  return !!r;
}

export async function setPin(did: string, userId: string, pin: string) {
  if (!PIN_RE.test(pin)) return { ok: false, error: "PIN 4-8 digit hote hobe" };
  const salt = crypto.randomBytes(16).toString("hex");
  const pinHash = salt + ":" + hashPin(pin, salt);
  await prisma.diagnosticHrPin.upsert({
    where: { diagnosticId_userId: { diagnosticId: did, userId } },
    create: { diagnosticId: did, userId, pinHash },
    update: { pinHash, failCount: 0, lockedUntil: null },
  });
  return { ok: true };
}

export async function verifyPin(did: string, userId: string, pin: string) {
  const row = await prisma.diagnosticHrPin.findUnique({
    where: { diagnosticId_userId: { diagnosticId: did, userId } },
  });
  if (!row) return { ok: false, notSet: true, error: "PIN set kora nai" };
  if (row.lockedUntil && row.lockedUntil > new Date()) {
    return { ok: false, error: "Beshi vul PIN — kichukkhon por try korun" };
  }
  const [salt, h] = String(row.pinHash).split(":");
  const a = Buffer.from(hashPin(String(pin || ""), salt), "hex");
  const b = Buffer.from(h || "", "hex");
  const good = a.length === b.length && crypto.timingSafeEqual(a, b);
  if (good) {
    if (row.failCount) {
      await prisma.diagnosticHrPin.update({ where: { id: row.id }, data: { failCount: 0, lockedUntil: null } });
    }
    return { ok: true };
  }
  const fc = row.failCount + 1;
  await prisma.diagnosticHrPin.update({
    where: { id: row.id },
    data: fc >= MAX_FAIL
      ? { failCount: 0, lockedUntil: new Date(Date.now() + LOCK_MIN * 60000) }
      : { failCount: fc },
  });
  return { ok: false, error: fc >= MAX_FAIL ? "PIN lock holo (15 min)" : "Vul PIN" };
}

// Gate for sensitive owner actions. If owner has no PIN set → not enforced.
// Client sends header "x-hr-pin".
export async function pinGate(c: any, req: Request): Promise<NextResponse | null> {
  if (!c?.user?.id || !c?.diagnostic?.id) return null;
  if (!(await pinIsSet(c.diagnostic.id, c.user.id))) return null;
  const pin = req.headers.get("x-hr-pin") || "";
  const r = await verifyPin(c.diagnostic.id, c.user.id, pin);
  if (r.ok) return null;
  return NextResponse.json({ error: r.error, pinRequired: true }, { status: 403 });
}
