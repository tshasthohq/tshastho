import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { diagCtx } from "@/lib/diagnostic/api";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const c = await diagCtx(true);
  if (c.error) return c.error;
  const { id } = await params;
  const l = await prisma.diagnosticStaffLetter.findFirst({ where: { id, diagnosticId: c.diagnostic.id } });
  if (!l) return NextResponse.json({ message: "Pawa jayni" }, { status: 404 });
  const d = c.diagnostic;
  return NextResponse.json({ letter: l, center: { centerName: d.centerName, logo: d.logo, address: d.address, area: d.area, city: d.city, phone: d.phone } });
}
