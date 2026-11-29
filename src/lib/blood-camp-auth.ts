import { NextResponse } from "next/server";
import { getBankContext } from "@/lib/blood-bank";

export async function bankCtx(): Promise<{ bankId: string } | { res: Response }> {
  const c: any = await getBankContext();
  if (!c || c.error || !c.bankId) {
    const e = c?.error;
    return {
      res: e instanceof Response ? e : NextResponse.json({ error: typeof e === "string" ? e : "Blood bank access required" }, { status: 403 }),
    };
  }
  return { bankId: c.bankId };
}
