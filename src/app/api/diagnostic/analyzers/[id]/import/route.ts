import crypto from "crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { diagCtx } from "@/lib/diagnostic/api";
import { parseAnalyzer } from "@/lib/diagnostic/analyzer-parse";

const sha = (s: string) => crypto.createHash("sha256").update(s).digest("hex");

// Manual paste / file upload (no machine needed). Same parser as the live bridge.
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const c: any = await diagCtx(true);
  if (c.error) return c.error;
  const id = (await params).id;
  const an = await prisma.diagnosticAnalyzer.findFirst({ where: { id, diagnosticId: c.diagnostic.id } });
  if (!an) return NextResponse.json({ message: "Paoa jayni" }, { status: 404 });
  const p = z.object({ raw: z.string().min(3).max(200000) }).safeParse(await req.json().catch(() => ({})));
  if (!p.success) return NextResponse.json({ message: "Text din" }, { status: 400 });
  const raw = p.data.raw;
  let groups: any[] = [];
  try { groups = parseAnalyzer(an.protocol, raw); } catch { groups = []; }
  if (!groups.length) return NextResponse.json({ message: `Kono result parse kora jayni (${an.protocol} format thik ache?)` }, { status: 400 });
  let stored = 0, duplicate = 0;
  for (const g of groups) {
    try {
      await prisma.diagnosticAnalyzerMessage.create({ data: { diagnosticId: an.diagnosticId, analyzerId: an.id, rawHash: sha(raw + "|" + (g.sampleId || "")), sampleId: g.sampleId, raw, results: g.results, status: "RECEIVED" } });
      stored++;
    } catch (e: any) { if (e?.code === "P2002") duplicate++; else throw e; }
  }
  await prisma.diagnosticAnalyzer.update({ where: { id }, data: { lastSeenAt: new Date() } });
  return NextResponse.json({ success: true, stored, duplicate });
}
