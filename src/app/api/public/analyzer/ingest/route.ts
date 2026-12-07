import crypto from "crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { parseAnalyzer } from "@/lib/diagnostic/analyzer-parse";

const sha = (s: string) => crypto.createHash("sha256").update(s).digest("hex");

const body = z.object({
  messages: z.array(z.object({
    raw: z.string().max(200000).optional(),
    sampleId: z.string().max(80).optional(),
    results: z.array(z.object({ code: z.string().max(60), value: z.string().max(200), unit: z.string().max(40).optional(), flag: z.string().max(20).optional() })).max(500).optional(),
  })).min(1).max(50),
});

// Called by the lab-PC bridge (or file upload). Auth: header x-analyzer-key.
export async function POST(req: Request) {
  const key = req.headers.get("x-analyzer-key") || "";
  if (!key.startsWith("azk_")) return NextResponse.json({ message: "Key nai" }, { status: 401 });
  const an = await prisma.diagnosticAnalyzer.findUnique({ where: { keyHash: sha(key) } });
  if (!an || !an.isActive) return NextResponse.json({ message: "Key thik nai" }, { status: 401 });
  const p = body.safeParse(await req.json().catch(() => ({})));
  if (!p.success) return NextResponse.json({ message: "Data thik nai" }, { status: 400 });

  let stored = 0, duplicate = 0, errors = 0;
  for (const m of p.data.messages) {
    const raw = m.raw ?? JSON.stringify(m.results ?? []);
    let groups = m.results ? [{ sampleId: m.sampleId || null, results: m.results }] : [];
    if (!m.results) { try { groups = parseAnalyzer(an.protocol, raw); } catch { groups = []; } }
    const rows = groups.length
      ? groups.map((g) => ({ sampleId: g.sampleId, results: g.results as any, status: "RECEIVED", error: null as string | null }))
      : [{ sampleId: m.sampleId || null, results: null as any, status: "ERROR", error: "Kono result parse kora jayni" }];
    for (const r of rows) {
      try {
        await prisma.diagnosticAnalyzerMessage.create({
          data: { diagnosticId: an.diagnosticId, analyzerId: an.id, rawHash: sha(raw + "|" + (r.sampleId || "")), sampleId: r.sampleId, raw: raw.slice(0, 200000), results: r.results ?? undefined, status: r.status, error: r.error },
        });
        if (r.status === "ERROR") errors++; else stored++;
      } catch (e: any) {
        if (e?.code === "P2002") duplicate++; else { console.error("Analyzer ingest error:", e); errors++; }
      }
    }
  }
  await prisma.diagnosticAnalyzer.update({ where: { id: an.id }, data: { lastSeenAt: new Date() } });
  return NextResponse.json({ success: true, stored, duplicate, errors });
}
