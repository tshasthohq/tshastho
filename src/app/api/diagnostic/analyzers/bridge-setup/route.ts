import crypto from "crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { diagCtx } from "@/lib/diagnostic/api";
import { writeAudit } from "@/lib/diagnostic/audit";
import { BRIDGE_JS } from "@/lib/diagnostic/bridge-source";
import { buildSetupBat } from "@/lib/diagnostic/bridge-setup";

const sha = (s: string) => crypto.createHash("sha256").update(s).digest("hex");
const newKey = () => "azk_" + crypto.randomBytes(24).toString("hex");

// Owner downloads a ready installer. Each selected machine gets a NEW key (old key stops working).
export async function POST(req: Request) {
  const c: any = await diagCtx(true);
  if (c.error) return c.error;
  const p = z.object({ ids: z.array(z.string()).min(1).max(30), server: z.string().url().max(200) }).safeParse(await req.json().catch(() => ({})));
  if (!p.success) return NextResponse.json({ message: "Data thik nai" }, { status: 400 });
  const list = await prisma.diagnosticAnalyzer.findMany({ where: { id: { in: p.data.ids }, diagnosticId: c.diagnostic.id, isActive: true } });
  const ready = list.filter((a: any) => a.bridgeConfig);
  if (!ready.length) return NextResponse.json({ message: "Age machine-er Connection set korun" }, { status: 400 });
  const channels: any[] = [];
  for (const a of ready as any[]) {
    const key = newKey();
    await prisma.diagnosticAnalyzer.update({ where: { id: a.id }, data: { keyHash: sha(key), keyHint: key.slice(-4), updatedBy: String(c.user?.id ?? "") } });
    await writeAudit(prisma, { diagnosticId: c.diagnostic.id, entity: "ANALYZER", entityId: a.id, entityLabel: `${a.company} ${a.model}`, action: "UPDATE", user: c.user, changes: [{ field: "key", from: "****" + (a.keyHint || ""), to: "new key (bridge setup)" }] } as any);
    channels.push({ name: a.name.replace(/[^\w .-]/g, ""), key, ...a.bridgeConfig });
  }
  return NextResponse.json({ success: true, filename: "Tshastho-Bridge-Setup.bat", content: buildSetupBat(p.data.server.replace(/\/$/, ""), channels, BRIDGE_JS) });
}
