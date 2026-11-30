import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { prisma } from "@/lib/prisma";
import { diagCtx } from "@/lib/diagnostic/api";

export const dynamic = "force-dynamic";
const BUCKET = "tshastho_private_docs";
const MIME: Record<string, string> = { jpg: "image/jpeg", png: "image/png", webp: "image/webp", pdf: "application/pdf" };

export async function GET(req: Request) {
  const c = await diagCtx(false);
  if (c.error) return c.error;
  const did = c.diagnostic.id;
  const path = (new URL(req.url).searchParams.get("path") || "").replace(/^private:/, "");
  if (!/^licenses\/[A-Za-z0-9_.-]+$/.test(path)) return NextResponse.json({ message: "Invalid path" }, { status: 400 });

  // Ei file ei diagnostic-er HR record-e ache kina (staff hole shudhu nijer)
  const vals = [`private:${path}`, path];
  const own = c.staff ? { staffId: c.staff.id } : {};
  const [a, b, d] = await Promise.all([
    prisma.diagnosticStaffProfile.findFirst({ where: { diagnosticId: did, photoUrl: { in: vals }, ...own }, select: { id: true } }),
    prisma.diagnosticStaffDocument.findFirst({ where: { diagnosticId: did, fileUrl: { in: vals }, ...own }, select: { id: true } }),
    prisma.diagnosticAttendance.findFirst({ where: { diagnosticId: did, OR: [{ inSelfie: { in: vals } }, { outSelfie: { in: vals } }], ...own }, select: { id: true } }),
  ]);
  if (!a && !b && !d) return NextResponse.json({ message: "Not allowed" }, { status: 403 });

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return NextResponse.json({ message: "Storage not configured" }, { status: 500 });
  const { data, error } = await createClient(url, key).storage.from(BUCKET).download(path);
  if (error || !data) return NextResponse.json({ message: "File not found" }, { status: 404 });
  const ext = path.split(".").pop() || "";
  return new NextResponse(await data.arrayBuffer(), {
    headers: { "Content-Type": MIME[ext] || "application/octet-stream", "Content-Disposition": "inline", "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" },
  });
}
