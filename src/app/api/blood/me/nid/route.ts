import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth/user";
import { limitByIp } from "@/lib/blood-rate-limit";
import { nidStorage } from "@/lib/blood-nid";

export const dynamic = "force-dynamic";
const TYPES = ["image/jpeg", "image/png", "image/webp"];

export async function POST(req: Request) {
  const lim = limitByIp(req, "blood-nid", 10, 60 * 60_000);
  if (!lim.ok) return NextResponse.json({ error: "Too many attempts. Try later." }, { status: 429 });
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const donor = await prisma.bloodDonor.findUnique({ where: { userId: user.id }, select: { id: true, verified: true } });
    if (!donor) return NextResponse.json({ error: "Register as a donor first" }, { status: 404 });
    if (donor.verified) return NextResponse.json({ error: "Already verified" }, { status: 400 });
    const fd = await req.formData().catch(() => null);
    const file = fd?.get("file") as File | null;
    if (!file) return NextResponse.json({ error: "Choose a photo" }, { status: 400 });
    if (!TYPES.includes(file.type)) return NextResponse.json({ error: "Only JPG, PNG or WEBP photo" }, { status: 400 });
    if (file.size > 5 * 1024 * 1024) return NextResponse.json({ error: "Photo must be under 5MB" }, { status: 400 });
    const st = nidStorage();
    if (!st) return NextResponse.json({ error: "Storage is not configured" }, { status: 500 });
    const path = `blood-nid/${donor.id}/${Date.now()}.jpg`;
    const up = await st.upload(path, Buffer.from(await file.arrayBuffer()), { contentType: file.type });
    if (up.error) return NextResponse.json({ error: "Upload failed" }, { status: 500 });
    await prisma.bloodDonor.update({ where: { id: donor.id }, data: { nidPath: path, nidUploadedAt: new Date() } });
    return NextResponse.json({ success: true });
  } catch (e) {
    console.error("[BLOOD_NID_POST]", e);
    return NextResponse.json({ error: "Upload failed" }, { status: 500 });
  }
}
