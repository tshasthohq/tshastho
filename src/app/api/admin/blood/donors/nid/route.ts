import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth/guards";
import { nidStorage } from "@/lib/blood-nid";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const a: any = await requireRole(["SUPER_ADMIN"]);
  if (a?.error) return a.error instanceof Response ? a.error : NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const donorId = new URL(req.url).searchParams.get("donorId") || "";
  try {
    const d = await prisma.bloodDonor.findUnique({ where: { id: donorId }, select: { nidPath: true } });
    if (!d?.nidPath) return NextResponse.json({ error: "No NID uploaded" }, { status: 404 });
    const st = nidStorage();
    if (!st) return NextResponse.json({ error: "Storage is not configured" }, { status: 500 });
    const { data } = await st.createSignedUrl(d.nidPath, 300);
    if (!data?.signedUrl) return NextResponse.json({ error: "Could not open file" }, { status: 500 });
    return NextResponse.json({ url: data.signedUrl }, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    console.error("[ADMIN_NID_GET]", e);
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}
