import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth/user";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const b = await req.json().catch(() => ({}));
    if (typeof b.show !== "boolean") return NextResponse.json({ error: "show must be true or false" }, { status: 400 });
    const r = await prisma.bloodDonor.updateMany({ where: { userId: user.id }, data: { showOnWall: b.show } });
    if (r.count === 0) return NextResponse.json({ error: "Register as a donor first" }, { status: 404 });
    return NextResponse.json({ success: true, showOnWall: b.show });
  } catch (e) {
    console.error("[BLOOD_WALL]", e);
    return NextResponse.json({ error: "Failed to update" }, { status: 500 });
  }
}
