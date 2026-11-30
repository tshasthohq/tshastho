import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { diagCtx } from "@/lib/diagnostic/api";
import { logSecurity, pinIsSet, setPin, verifyPin } from "@/lib/diagnostic/security";

async function team(c: any) {
  const did = c.diagnostic.id as string;
  const staff = await prisma.diagnosticStaff.findMany({
    where: { diagnosticId: did },
    select: { userId: true, role: true, isActive: true },
  });
  const ids = [c.user.id as string, ...staff.map((s: any) => s.userId as string)];
  const users = await prisma.user.findMany({
    where: { id: { in: ids } },
    select: { id: true, name: true, email: true },
  });
  const role: Record<string, string> = { [c.user.id]: "OWNER" };
  staff.forEach((s: any) => (role[s.userId] = s.role));
  return { did, ids, users, role };
}

export async function GET() {
  const c: any = await diagCtx(true);
  if (c.error) return c.error;
  const { did, ids, users, role } = await team(c);
  const [events, sessions, hasPin] = await Promise.all([
    prisma.diagnosticSecurityEvent.findMany({
      where: { diagnosticId: did },
      orderBy: { createdAt: "desc" },
      take: 150,
    }),
    prisma.session.findMany({
      where: { userId: { in: ids }, expiresAt: { gt: new Date() } },
      select: { id: true, userId: true, ipAddress: true, userAgent: true, createdAt: true, expiresAt: true },
      orderBy: { createdAt: "desc" },
    }),
    pinIsSet(did, c.user.id),
  ]);
  const who: Record<string, any> = {};
  users.forEach((u: any) => (who[u.id] = { name: u.name, email: u.email, role: role[u.id] }));
  return NextResponse.json({ events, sessions, who, hasPin, me: c.user.id });
}

export async function POST(req: Request) {
  const c: any = await diagCtx(true);
  if (c.error) return c.error;
  const b: any = await req.json().catch(() => ({}));
  const { did, ids } = await team(c);

  if (b.action === "force_logout") {
    const uid = String(b.userId || "");
    if (!ids.includes(uid)) return NextResponse.json({ error: "User paowa jay nai" }, { status: 404 });
    if (uid === c.user.id) return NextResponse.json({ error: "Nijer session ekhane logout kora jabe na" }, { status: 400 });
    const r = await prisma.session.deleteMany({ where: { userId: uid } });
    await logSecurity(uid, "FORCE_LOGOUT", req, "by owner, sessions=" + r.count);
    return NextResponse.json({ ok: true, count: r.count });
  }

  if (b.action === "set_pin") {
    if (await pinIsSet(did, c.user.id)) {
      const v = await verifyPin(did, c.user.id, String(b.currentPin || ""));
      if (!v.ok) return NextResponse.json({ error: v.error }, { status: 403 });
    }
    const r = await setPin(did, c.user.id, String(b.pin || ""));
    if (!r.ok) return NextResponse.json({ error: r.error }, { status: 400 });
    await logSecurity(c.user.id, "PIN_SET", req);
    return NextResponse.json({ ok: true });
  }

  if (b.action === "verify_pin") {
    const v = await verifyPin(did, c.user.id, String(b.pin || ""));
    if (!v.ok) await logSecurity(c.user.id, "PIN_FAILED", req);
    return NextResponse.json(v, { status: v.ok ? 200 : 403 });
  }

  if (b.action === "remove_pin") {
    const v = await verifyPin(did, c.user.id, String(b.currentPin || ""));
    if (!v.ok) return NextResponse.json({ error: v.error }, { status: 403 });
    await prisma.diagnosticHrPin.deleteMany({ where: { diagnosticId: did, userId: c.user.id } });
    await logSecurity(c.user.id, "PIN_REMOVED", req);
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}
