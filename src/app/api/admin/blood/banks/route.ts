import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth/guards";

export const dynamic = "force-dynamic";

async function guard() {
  const a: any = await requireRole(["SUPER_ADMIN"]);
  if (a?.error) return a.error instanceof Response ? a.error : NextResponse.json({ error: "Forbidden" }, { status: 403 });
  return null;
}

export async function GET() {
  const g = await guard(); if (g) return g;
  try {
    const banks = await prisma.bloodBank.findMany({
      orderBy: { createdAt: "desc" },
      take: 200,
      select: { id: true, name: true, phone: true, district: true, dghsLicense: true, user: { select: { id: true, name: true, email: true, status: true } } },
    });
    return NextResponse.json({ banks }, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    console.error("[ADMIN_BANKS_GET]", e);
    return NextResponse.json({ error: "Failed to load banks" }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  const g = await guard(); if (g) return g;
  let b: any;
  try { b = await req.json(); } catch { return NextResponse.json({ error: "Invalid JSON" }, { status: 400 }); }
  if (typeof b?.bankId !== "string" || typeof b?.suspended !== "boolean") return NextResponse.json({ error: "bankId and suspended are required" }, { status: 400 });
  try {
    const bank = await prisma.bloodBank.findUnique({ where: { id: b.bankId }, select: { userId: true } });
    if (!bank) return NextResponse.json({ error: "Bank not found" }, { status: 404 });
    await prisma.user.update({ where: { id: bank.userId }, data: { status: b.suspended ? "SUSPENDED" : "APPROVED" } });
    return NextResponse.json({ success: true, status: b.suspended ? "SUSPENDED" : "APPROVED" });
  } catch (e) {
    console.error("[ADMIN_BANKS_PATCH]", e);
    return NextResponse.json({ error: "Failed to update bank" }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  const g = await guard(); if (g) return g;
  let b: any;
  try { b = await req.json(); } catch { return NextResponse.json({ error: "Invalid JSON" }, { status: 400 }); }
  if (typeof b?.bankId !== "string" || typeof b?.confirmName !== "string") return NextResponse.json({ error: "bankId and confirmName are required" }, { status: 400 });
  try {
    const bank = await prisma.bloodBank.findUnique({ where: { id: b.bankId }, select: { name: true, userId: true } });
    if (!bank) return NextResponse.json({ error: "Bank not found" }, { status: 404 });
    if (bank.name.trim().toLowerCase() !== b.confirmName.trim().toLowerCase()) return NextResponse.json({ error: "Name does not match" }, { status: 400 });
    await prisma.user.delete({ where: { id: bank.userId } });
    return NextResponse.json({ success: true });
  } catch (e) {
    console.error("[ADMIN_BANKS_DELETE]", e);
    return NextResponse.json({ error: "This account has linked records and cannot be deleted. Suspend it instead." }, { status: 409 });
  }
}
