import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { diagCtx } from "@/lib/diagnostic/api";
import { writeAudit } from "@/lib/diagnostic/audit";

type P = { params: Promise<{ id: string }> };
const Create = z.object({
  type: z.enum(["NID", "CERTIFICATE", "APPOINTMENT", "CONTRACT", "LICENSE", "OTHER"]),
  title: z.string().trim().min(1).max(150),
  fileUrl: z.string().trim().min(1).max(500),
  expiryDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().nullable(),
});
const Void = z.object({ docId: z.string().min(1), reason: z.string().trim().min(3, "Enter a reason").max(300) });

async function own(id: string, diagnosticId: string) {
  return prisma.diagnosticStaff.findFirst({ where: { id, diagnosticId } });
}

export async function GET(_r: Request, { params }: P) {
  const c = await diagCtx(true);
  if (c.error) return c.error;
  const { id } = await params;
  const rows = await prisma.diagnosticStaffDocument.findMany({
    where: { diagnosticId: c.diagnostic.id, staffId: id, voidedAt: null },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json(rows);
}

export async function POST(req: Request, { params }: P) {
  const c = await diagCtx(true);
  if (c.error) return c.error;
  const { id } = await params;
  if (!(await own(id, c.diagnostic.id))) return NextResponse.json({ message: "Staff not found" }, { status: 404 });
  const p = Create.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ message: "Invalid data" }, { status: 400 });
  const row = await prisma.diagnosticStaffDocument.create({
    data: { diagnosticId: c.diagnostic.id, staffId: id, createdBy: c.user.id, ...p.data },
  });
  await writeAudit(prisma, {
    diagnosticId: c.diagnostic.id, entity: "STAFF_DOCUMENT", entityId: row.id,
    entityLabel: `${p.data.type}: ${p.data.title}`, action: "CREATE", user: c.user,
  } as any);
  return NextResponse.json(row);
}

export async function PATCH(req: Request, { params }: P) {
  const c = await diagCtx(true);
  if (c.error) return c.error;
  const { id } = await params;
  const p = Void.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ message: p.error.issues[0]?.message || "Invalid data" }, { status: 400 });
  const doc = await prisma.diagnosticStaffDocument.findFirst({
    where: { id: p.data.docId, staffId: id, diagnosticId: c.diagnostic.id, voidedAt: null },
  });
  if (!doc) return NextResponse.json({ message: "Document not found" }, { status: 404 });
  await prisma.diagnosticStaffDocument.update({
    where: { id: doc.id }, data: { voidedAt: new Date(), voidedBy: c.user.id },
  });
  await writeAudit(prisma, {
    diagnosticId: c.diagnostic.id, entity: "STAFF_DOCUMENT", entityId: doc.id,
    entityLabel: `${doc.type}: ${doc.title}`, action: "VOID", user: c.user, reason: p.data.reason,
  } as any);
  return NextResponse.json({ ok: true });
}
