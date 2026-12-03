import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { diagCtx } from "@/lib/diagnostic/api";
import { writeAudit } from "@/lib/diagnostic/audit";
import { SEED } from "@/lib/diagnostic/snippetSeed";

const schema = z.object({
  code: z.string().trim().min(1).max(24).regex(/^[A-Za-z0-9_.\-]+$/, "Code-e shudhu letter/number/-/_/."),
  title: z.string().trim().min(1).max(120),
  body: z.string().min(1).max(8000),
  modality: z.enum(["ANY", "USG", "ECHO", "CT", "MRI", "XRAY", "MAMMO", "OTHER"]).default("ANY"),
  category: z.string().trim().max(30).optional().nullable(),
  isActive: z.boolean().optional(),
  scope: z.enum(["GLOBAL", "PERSONAL"]).optional(),
});
const me = (c: any) => String(c.user?.id ?? "");
const isOwner = (c: any) => !c.staff;

export async function GET(req: Request) {
  const c: any = await diagCtx(false);
  if (c.error) return c.error;
  const all = new URL(req.url).searchParams.get("all") === "1" && isOwner(c);
  const rows = await prisma.diagnosticSnippet.findMany({
    where: {
      diagnosticId: c.diagnostic.id,
      ...(all ? {} : { isActive: true }),
      OR: [{ scope: "GLOBAL" }, { scope: "PERSONAL", ownerId: me(c) }],
    },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    take: 3000,
  });
  return NextResponse.json({
    success: true,
    rows: rows.map((r) => ({ id: r.id, code: r.code, title: r.title, body: r.body, modality: r.modality, category: r.category, isActive: r.isActive, scope: r.scope, mine: r.scope === "PERSONAL" })),
  });
}

export async function POST(req: Request) {
  const c: any = await diagCtx(false);
  if (c.error) return c.error;
  const did = c.diagnostic.id as string;
  const raw = await req.json().catch(() => ({}));
  if (raw?.seed) {
    if (!isOwner(c)) return NextResponse.json({ message: "Shudhu owner" }, { status: 403 });
    const have = new Set((await prisma.diagnosticSnippet.findMany({ where: { diagnosticId: did, scope: "GLOBAL" }, select: { code: true } })).map((x) => x.code.toLowerCase()));
    const fresh = SEED.filter((s) => !have.has(s.code.toLowerCase()));
    if (fresh.length)
      await prisma.diagnosticSnippet.createMany({ data: fresh.map((s) => ({ diagnosticId: did, scope: "GLOBAL", modality: s.modality, code: s.code, title: s.title, body: s.body, category: s.category, createdBy: me(c) })) });
    await writeAudit(prisma, { diagnosticId: did, entity: "SNIPPET", entityId: "seed", entityLabel: `Starter library +${fresh.length}`, action: "CREATE", user: c.user } as any);
    return NextResponse.json({ success: true, added: fresh.length });
  }
  const p = schema.safeParse(raw);
  if (!p.success) return NextResponse.json({ message: p.error.issues[0]?.message || "Data thik nai" }, { status: 400 });
  const d = p.data;
  const scope = isOwner(c) && d.scope !== "PERSONAL" ? "GLOBAL" : "PERSONAL";
  const ownerId = scope === "PERSONAL" ? me(c) : null;
  if (scope === "PERSONAL") {
    const cnt = await prisma.diagnosticSnippet.count({ where: { diagnosticId: did, scope: "PERSONAL", ownerId, isActive: true } });
    if (cnt >= 300) return NextResponse.json({ message: "Personal shortcut limit (300) shesh" }, { status: 400 });
  }
  const dup = await prisma.diagnosticSnippet.findFirst({ where: { diagnosticId: did, scope, isActive: true, code: { equals: d.code, mode: "insensitive" }, ...(ownerId ? { ownerId } : {}) } });
  if (dup) return NextResponse.json({ message: `"${d.code}" code ager-i ache` }, { status: 409 });
  const row = await prisma.diagnosticSnippet.create({ data: { diagnosticId: did, scope, ownerId, modality: d.modality, code: d.code, title: d.title, body: d.body, category: d.category || null, createdBy: me(c) } });
  await writeAudit(prisma, { diagnosticId: did, entity: "SNIPPET", entityId: row.id, entityLabel: d.code, action: "CREATE", user: c.user } as any);
  return NextResponse.json({ success: true, row }, { status: 201 });
}

async function guard(c: any, id: string) {
  const old = await prisma.diagnosticSnippet.findFirst({ where: { id, diagnosticId: c.diagnostic.id } });
  if (!old) return { err: NextResponse.json({ message: "Paoa jayni" }, { status: 404 }) };
  const ok = old.scope === "PERSONAL" ? old.ownerId === me(c) : isOwner(c);
  if (!ok) return { err: NextResponse.json({ message: "Ei snippet apni change korte parben na" }, { status: 403 }) };
  return { old };
}

export async function PATCH(req: Request) {
  const c: any = await diagCtx(false);
  if (c.error) return c.error;
  const id = new URL(req.url).searchParams.get("id") || "";
  const g: any = await guard(c, id);
  if (g.err) return g.err;
  const old = g.old;
  const p = schema.partial().safeParse(await req.json().catch(() => ({})));
  if (!p.success) return NextResponse.json({ message: p.error.issues[0]?.message || "Data thik nai" }, { status: 400 });
  const { scope: _s, ...d } = p.data as any;
  const changes: any[] = [];
  for (const k of ["code", "title", "body", "modality", "category", "isActive"] as const)
    if (d[k] !== undefined && String(d[k] ?? "") !== String((old as any)[k] ?? "")) changes.push({ field: k, from: (old as any)[k], to: d[k] });
  if (!changes.length) return NextResponse.json({ success: true });
  await prisma.diagnosticSnippet.update({ where: { id }, data: { ...d, updatedBy: me(c) } });
  await writeAudit(prisma, { diagnosticId: c.diagnostic.id, entity: "SNIPPET", entityId: id, entityLabel: old.code, action: "UPDATE", user: c.user, changes } as any);
  return NextResponse.json({ success: true });
}

export async function DELETE(req: Request) {
  const c: any = await diagCtx(false);
  if (c.error) return c.error;
  const id = new URL(req.url).searchParams.get("id") || "";
  const g: any = await guard(c, id);
  if (g.err) return g.err;
  await prisma.diagnosticSnippet.update({ where: { id }, data: { isActive: false, updatedBy: me(c) } });
  await writeAudit(prisma, { diagnosticId: c.diagnostic.id, entity: "SNIPPET", entityId: id, entityLabel: g.old.code, action: "DELETE", user: c.user } as any);
  return NextResponse.json({ success: true });
}
