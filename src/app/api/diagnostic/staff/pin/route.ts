import { NextResponse } from "next/server";
import { diagCtx } from "@/lib/diagnostic/api";
import { verifyPassword } from "@/lib/auth/password";

// POST { pin } = nijer staff PIN check | { signerId, pin } = reporting doctor change
export async function POST(req: Request) {
  const c = await diagCtx();
  if (c.error) return c.error;
  const body = await req.json().catch(() => ({}));
  const pin = String(body?.pin ?? "");
  if (!/^\d{4}$/.test(pin)) return NextResponse.json({ message: "4 digit PIN din" }, { status: 400 });
  if (body?.signerId) {
    const hash = (c.diagnostic.metadata as any)?.doctorPins?.[String(body.signerId)];
    if (!hash) return NextResponse.json({ success: true, message: "Doctor change ✓ (PIN set kora nai)" });
    const ok = await verifyPassword(pin, hash);
    return ok
      ? NextResponse.json({ success: true, message: "Doctor change ✓" })
      : NextResponse.json({ message: "Vul doctor PIN" }, { status: 403 });
  }
  const hash = (c.staff?.permissions as any)?.pinHash;
  if (!hash) return NextResponse.json({ success: true, message: "PIN set kora nai" });
  const ok = await verifyPassword(pin, hash);
  return ok
    ? NextResponse.json({ success: true, message: "PIN thik ✓" })
    : NextResponse.json({ message: "Vul PIN" }, { status: 403 });
}
