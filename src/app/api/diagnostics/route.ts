import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const list = await prisma.diagnostic.findMany({
    where: { user: { status: "APPROVED" } },
    select: {
      id: true, centerName: true, logo: true, tagline: true, address: true, area: true, city: true,
      phone: true, isOpen: true, openTime: true, closeTime: true, homeCollection: true,
      _count: { select: { tests: true, packages: true } },
    },
    orderBy: { centerName: "asc" },
    take: 200,
  });
  return NextResponse.json({ success: true, centers: list });
}
