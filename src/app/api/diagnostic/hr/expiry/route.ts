import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { diagCtx } from "@/lib/diagnostic/api";
import { dhakaDate } from "@/lib/diagnostic/hr";

export async function GET(req: Request) {
  const c = await diagCtx(true);
  if (c.error) return c.error;
  const days = Math.min(365, Math.max(1, Number(new URL(req.url).searchParams.get("days")) || 60));
  const today = dhakaDate();
  const limit = dhakaDate(new Date(Date.now() + days * 86400000));
  const did = c.diagnostic.id;
  const [lic, prob, docs] = await Promise.all([
    prisma.diagnosticStaffProfile.findMany({
      where: { diagnosticId: did, licenseExpiry: { not: null, lte: limit }, employmentStatus: { in: ["ACTIVE", "PROBATION"] } },
    }),
    prisma.diagnosticStaffProfile.findMany({
      where: { diagnosticId: did, probationEnd: { not: null, lte: limit, gte: today }, employmentStatus: "PROBATION" },
    }),
    prisma.diagnosticStaffDocument.findMany({
      where: { diagnosticId: did, voidedAt: null, expiryDate: { not: null, lte: limit } },
    }),
  ]);
  const ids = [...new Set([...lic.map((x) => x.staffId), ...prob.map((x) => x.staffId), ...docs.map((x) => x.staffId)])];
  const staff = await prisma.diagnosticStaff.findMany({ where: { id: { in: ids }, diagnosticId: did } });
  const users = await prisma.user.findMany({ where: { id: { in: staff.map((s) => s.userId) } }, select: { id: true, name: true } });
  const uname = new Map(users.map((u) => [u.id, u.name]));
  const name = new Map(staff.map((s) => [s.id, uname.get(s.userId) || "Staff"]));
  const left = (d: string) => Math.round((Date.parse(d) - Date.parse(today)) / 86400000);
  const items = [
    ...lic.map((x) => ({ kind: "LICENSE", staffId: x.staffId, name: name.get(x.staffId), label: `${x.licenseBody || ""} ${x.licenseNo || ""}`.trim(), date: x.licenseExpiry!, daysLeft: left(x.licenseExpiry!) })),
    ...docs.map((x) => ({ kind: "DOCUMENT", staffId: x.staffId, name: name.get(x.staffId), label: `${x.type}: ${x.title}`, date: x.expiryDate!, daysLeft: left(x.expiryDate!) })),
    ...prob.map((x) => ({ kind: "PROBATION", staffId: x.staffId, name: name.get(x.staffId), label: "Probation shesh", date: x.probationEnd!, daysLeft: left(x.probationEnd!) })),
  ].sort((a, b) => a.daysLeft - b.daysLeft);
  return NextResponse.json({ days, items });
}
