import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { diagCtx } from "@/lib/diagnostic/api";
import { writeAudit } from "@/lib/diagnostic/audit";

const D = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const Issue = z.object({ staffId: z.string(), type: z.string().max(30), title: z.string().trim().min(2).max(120), body: z.string().trim().min(10).max(8000), lang: z.enum(["EN", "BN"]), issuedDate: D });
const Void = z.object({ id: z.string(), reason: z.string().trim().min(3).max(300) });
const err = (m: string, s = 400) => NextResponse.json({ message: m }, { status: s });

export async function GET(req: Request) {
  const c = await diagCtx(true);
  if (c.error) return c.error;
  const did = c.diagnostic.id;
  const staffId = new URL(req.url).searchParams.get("staffId") || "";
  const staff = await prisma.diagnosticStaff.findFirst({ where: { id: staffId, diagnosticId: did }, select: { id: true, user: { select: { name: true } } } });
  if (!staff) return err("Staff pawa jayni", 404);
  const [profile, sal, letters] = await Promise.all([
    prisma.diagnosticStaffProfile.findFirst({ where: { diagnosticId: did, staffId }, select: { designation: true, joinDate: true, exitDate: true } }),
    prisma.diagnosticSalaryStructure.findMany({ where: { diagnosticId: did, staffId, effectiveFrom: { lte: new Date(Date.now() + 6 * 3600000).toISOString().slice(0, 10) } }, orderBy: [{ effectiveFrom: "desc" }, { createdAt: "desc" }], take: 1 }),
    prisma.diagnosticStaffLetter.findMany({ where: { diagnosticId: did, staffId }, orderBy: { createdAt: "desc" }, take: 50 }),
  ]);
  const s: any = sal[0];
  const n = (v: any) => Number(v || 0);
  const gross = s && (s.salaryType === "MONTHLY" || s.salaryType === "HYBRID") ? n(s.basic) + n(s.houseRent) + n(s.medical) + n(s.conveyance) + n(s.otherAllow) : null;
  return NextResponse.json({
    vars: { name: staff.user?.name || "", designation: profile?.designation || "", joinDate: profile?.joinDate || "", exitDate: profile?.exitDate || "", gross, center: c.diagnostic.centerName || "" },
    letters,
  });
}

export async function POST(req: Request) {
  const c = await diagCtx(true);
  if (c.error) return c.error;
  const p = Issue.safeParse(await req.json().catch(() => null));
  if (!p.success) return err("Data thik nai (title ar body lagbe)");
  const d = p.data, did = c.diagnostic.id;
  const staff = await prisma.diagnosticStaff.findFirst({ where: { id: d.staffId, diagnosticId: did }, select: { id: true, user: { select: { name: true } } } });
  if (!staff) return err("Staff pawa jayni", 404);
  const year = d.issuedDate.slice(0, 4);
  const seq = (await prisma.diagnosticStaffLetter.count({ where: { diagnosticId: did, refNo: { startsWith: `HR-${year}-` } } })) + 1;
  const refNo = `HR-${year}-${String(seq).padStart(4, "0")}`;
  const row = await prisma.diagnosticStaffLetter.create({ data: { diagnosticId: did, staffId: d.staffId, type: d.type, title: d.title, body: d.body, refNo, lang: d.lang, issuedDate: d.issuedDate, issuedBy: c.user.id } });
  await writeAudit(prisma, { diagnosticId: did, entity: "STAFF_LETTER", entityId: row.id, entityLabel: `${refNo} ${d.title} - ${staff.user?.name || ""}`, action: "CREATE", user: c.user } as any);
  return NextResponse.json(row);
}

export async function PATCH(req: Request) {
  const c = await diagCtx(true);
  if (c.error) return c.error;
  const p = Void.safeParse(await req.json().catch(() => null));
  if (!p.success) return err("Void-er karon likhun (min 3 akkhor)");
  const l = await prisma.diagnosticStaffLetter.findFirst({ where: { id: p.data.id, diagnosticId: c.diagnostic.id } });
  if (!l) return err("Pawa jayni", 404);
  if (l.voidedAt) return err("Already void", 409);
  const row = await prisma.diagnosticStaffLetter.update({ where: { id: l.id }, data: { voidedAt: new Date(), voidedBy: c.user.id, voidReason: p.data.reason } });
  await writeAudit(prisma, { diagnosticId: c.diagnostic.id, entity: "STAFF_LETTER", entityId: l.id, entityLabel: `${l.refNo} ${l.title}`, action: "VOID", user: c.user, reason: p.data.reason } as any);
  return NextResponse.json(row);
}
