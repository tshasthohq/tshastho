import { NextResponse } from "next/server";
import { z } from "zod";
import { diagCtx } from "@/lib/diagnostic/api";
import { sendProviderSms, smsEnabled } from "@/lib/sms/provider";

const schema = z.object({ to: z.string().min(6).max(20), text: z.string().min(1).max(640) });

export async function GET() {
  const c: any = await diagCtx(false);
  if (c.error) return c.error;
  return NextResponse.json({ success: true, enabled: smsEnabled() });
}

export async function POST(req: Request) {
  const c: any = await diagCtx(false);
  if (c.error) return c.error;
  const p = schema.safeParse(await req.json().catch(() => ({})));
  if (!p.success) return NextResponse.json({ message: "Data thik nai" }, { status: 400 });
  const r = await sendProviderSms(p.data.to, p.data.text);
  return NextResponse.json({ success: r.ok, mode: r.mode, message: r.message }, { status: r.ok || r.mode === "disabled" ? 200 : 502 });
}
