import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { prisma } from "@/lib/prisma";
import { diagCtx } from "@/lib/diagnostic/api";
import { writeAudit } from "@/lib/diagnostic/audit";

export const dynamic = "force-dynamic";
const BUCKET = "tshastho_private_docs";
const TYPES = ["image/jpeg", "image/png", "image/webp"];
const sb = () => {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  return url && key ? createClient(url, key) : null;
};
const me = (c: any) => String(c.user?.id ?? "");

async function itemOf(c: any, itemId: string) {
  return prisma.diagnosticOrderItem.findFirst({
    where: { id: itemId, order: { diagnosticId: c.diagnostic.id } },
    select: { id: true, verifiedAt: true, testName: true },
  });
}

export async function GET(req: Request) {
  const c: any = await diagCtx(false);
  if (c.error) return c.error;
  const itemId = new URL(req.url).searchParams.get("itemId") || "";
  if (!(await itemOf(c, itemId))) return NextResponse.json({ message: "Paoa jayni" }, { status: 404 });
  const rows = await prisma.diagnosticReportImage.findMany({ where: { diagnosticId: c.diagnostic.id, itemId }, orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] });
  const s = sb();
  const urls = new Map<string, string>();
  if (s && rows.length) {
    const { data } = await s.storage.from(BUCKET).createSignedUrls(rows.map((r) => r.path), 3600);
    for (const d of data || []) if (d.path && d.signedUrl) urls.set(d.path, d.signedUrl);
  }
  return NextResponse.json({ success: true, rows: rows.map((r) => ({ id: r.id, caption: r.caption, url: urls.get(r.path) || null })) });
}

export async function POST(req: Request) {
  const c: any = await diagCtx(false, ["lab.enter"]);
  if (c.error) return c.error;
  const did = c.diagnostic.id as string;
  const fd = await req.formData().catch(() => null);
  const itemId = String(fd?.get("itemId") || "");
  const file = fd?.get("file") as File | null;
  const caption = String(fd?.get("caption") || "").trim().slice(0, 160);
  const item = await itemOf(c, itemId);
  if (!item || !file) return NextResponse.json({ message: "Item ba file paoa jayni" }, { status: 400 });
  if (item.verifiedAt && c.staff) return NextResponse.json({ message: "Verified report-e image change kora jabe na" }, { status: 403 });
  if (!TYPES.includes(file.type)) return NextResponse.json({ message: "Shudhu JPG/PNG/WEBP" }, { status: 400 });
  if (file.size > 5 * 1024 * 1024) return NextResponse.json({ message: "Image 5MB-er beshi" }, { status: 400 });
  const cnt = await prisma.diagnosticReportImage.count({ where: { diagnosticId: did, itemId } });
  if (cnt >= 8) return NextResponse.json({ message: "Ekta report-e sorbocho 8 ta image" }, { status: 400 });
  const s = sb();
  if (!s) return NextResponse.json({ message: "Storage configure kora nai" }, { status: 500 });
  const path = `${did}/report/${itemId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;
  const up = await s.storage.from(BUCKET).upload(path, Buffer.from(await file.arrayBuffer()), { contentType: file.type || "image/jpeg" });
  if (up.error) return NextResponse.json({ message: "Upload fail" }, { status: 500 });
  const row = await prisma.diagnosticReportImage.create({ data: { diagnosticId: did, itemId, path, caption: caption || null, sortOrder: cnt, createdBy: me(c) } });
  await writeAudit(prisma, { diagnosticId: did, entity: "REPORT_IMAGE", entityId: row.id, entityLabel: item.testName, action: "CREATE", user: c.user } as any);
  return NextResponse.json({ success: true, id: row.id }, { status: 201 });
}

async function guard(c: any, id: string) {
  const row = await prisma.diagnosticReportImage.findFirst({ where: { id, diagnosticId: c.diagnostic.id } });
  if (!row) return { err: NextResponse.json({ message: "Paoa jayni" }, { status: 404 }) };
  const item = await itemOf(c, row.itemId);
  if (item?.verifiedAt && c.staff) return { err: NextResponse.json({ message: "Verified report-e image change kora jabe na" }, { status: 403 }) };
  return { row, item };
}

export async function PATCH(req: Request) {
  const c: any = await diagCtx(false, ["lab.enter"]);
  if (c.error) return c.error;
  const id = new URL(req.url).searchParams.get("id") || "";
  const g: any = await guard(c, id);
  if (g.err) return g.err;
  const b = await req.json().catch(() => ({}));
  const caption = String(b?.caption ?? "").trim().slice(0, 160);
  if (caption === (g.row.caption || "")) return NextResponse.json({ success: true });
  await prisma.diagnosticReportImage.update({ where: { id }, data: { caption: caption || null } });
  await writeAudit(prisma, { diagnosticId: c.diagnostic.id, entity: "REPORT_IMAGE", entityId: id, entityLabel: g.item?.testName || "", action: "UPDATE", user: c.user, changes: [{ field: "caption", from: g.row.caption, to: caption }] } as any);
  return NextResponse.json({ success: true });
}

export async function DELETE(req: Request) {
  const c: any = await diagCtx(false, ["lab.enter"]);
  if (c.error) return c.error;
  const id = new URL(req.url).searchParams.get("id") || "";
  const g: any = await guard(c, id);
  if (g.err) return g.err;
  const s = sb();
  if (s) await s.storage.from(BUCKET).remove([g.row.path]);
  await prisma.diagnosticReportImage.delete({ where: { id } });
  await writeAudit(prisma, { diagnosticId: c.diagnostic.id, entity: "REPORT_IMAGE", entityId: id, entityLabel: g.item?.testName || "", action: "DELETE", user: c.user } as any);
  return NextResponse.json({ success: true });
}
