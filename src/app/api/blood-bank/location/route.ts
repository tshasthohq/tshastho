import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { bankCtx } from "@/lib/blood-camp-auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const a = await bankCtx();
  if ("res" in a) return a.res;
  try {
    const bank = await prisma.bloodBank.findUnique({ where: { id: a.bankId }, select: { lat: true, lng: true } });
    return NextResponse.json({ lat: bank?.lat ?? null, lng: bank?.lng ?? null }, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    console.error("[BANK_LOCATION_GET]", e);
    return NextResponse.json({ error: "Failed to load location" }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  const a = await bankCtx();
  if ("res" in a) return a.res;
  let b: any;
  try { b = await req.json(); } catch { return NextResponse.json({ error: "Invalid JSON" }, { status: 400 }); }
  try {
    if (b?.clear === true) {
      await prisma.bloodBank.update({ where: { id: a.bankId }, data: { lat: null, lng: null } });
      return NextResponse.json({ success: true, lat: null, lng: null });
    }
    const lat = Number(b?.lat);
    const lng = Number(b?.lng);
    if (!Number.isFinite(lat) || !Number.isFinite(lng))
      return NextResponse.json({ error: "Invalid coordinates" }, { status: 400 });
    // Bangladesh bounding box, keeps junk and typos out
    if (lat < 20.5 || lat > 26.7 || lng < 88.0 || lng > 92.8)
      return NextResponse.json({ error: "Location must be inside Bangladesh" }, { status: 400 });
    const r = (n: number) => Math.round(n * 1e5) / 1e5;
    await prisma.bloodBank.update({ where: { id: a.bankId }, data: { lat: r(lat), lng: r(lng) } });
    return NextResponse.json({ success: true, lat: r(lat), lng: r(lng) });
  } catch (e) {
    console.error("[BANK_LOCATION_PATCH]", e);
    return NextResponse.json({ error: "Failed to save location" }, { status: 500 });
  }
}
