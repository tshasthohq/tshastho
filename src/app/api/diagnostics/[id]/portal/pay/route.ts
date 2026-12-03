import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { limitByIp } from "@/lib/blood-rate-limit";
import { portalLogin, phoneKey } from "@/lib/diagnostic/portal";

const Body = z.object({
  phone: z.string().min(10).max(20),
  code: z.string().min(1).max(40),
  orderId: z.string().min(1),
  provider: z.enum(["BKASH", "NAGAD"]),
  amount: z.coerce.number().positive().max(10000000),
  trxId: z.string().trim().regex(/^[A-Za-z0-9]{6,20}$/, "TrxID thik nai"),
  senderNo: z.string().trim().max(20).optional(),
});

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const lim = limitByIp(req, "diag-portal-pay", 10, 60 * 60 * 1000);
  if (!lim.ok) return NextResponse.json({ message: "Onek beshi request. Kichukkhon por try korun." }, { status: 429 });
  const { id } = await params;
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ message: p.error.issues[0]?.message || "Tothyo thik nai" }, { status: 400 });
  const d = p.data;
  const r = await portalLogin(id, d.phone, d.code);
  if (!r) return NextResponse.json({ message: "Login thik nai" }, { status: 401 });
  const o = r.orders.find((x) => x.id === d.orderId);
  if (!o) return NextResponse.json({ message: "Order paowa jayni" }, { status: 404 });
  const st = await prisma.diagnosticPaymentSetting.findUnique({ where: { diagnosticId: id } });
  if (!st || !st.isActive) return NextResponse.json({ message: "Online payment ekhon chalu nai" }, { status: 400 });
  if (!(d.provider === "BKASH" ? st.bkashNo : st.nagadNo)) return NextResponse.json({ message: "Ei method ekhon chalu nai" }, { status: 400 });
  if (d.amount > Number(o.due)) return NextResponse.json({ message: "Amount due (" + Number(o.due) + ") er beshi hote pare na" }, { status: 400 });
  const pendingCount = await prisma.diagnosticOnlinePayment.count({ where: { diagnosticId: id, orderId: o.id, status: "PENDING" } });
  if (pendingCount >= 3) return NextResponse.json({ message: "Age-r payment verify hoyni, ektu opekkha korun" }, { status: 400 });
  try {
    await prisma.diagnosticOnlinePayment.create({
      data: { diagnosticId: id, orderId: o.id, provider: d.provider, amount: d.amount, trxId: d.trxId.toUpperCase(), senderNo: d.senderNo || null, patientPhone: d.phone },
    });
  } catch (e: any) {
    if (e?.code === "P2002") {
      const old = await prisma.diagnosticOnlinePayment.findFirst({ where: { diagnosticId: id, provider: d.provider, trxId: d.trxId.toUpperCase() } });
      if (old && old.status === "REJECTED" && old.orderId === o.id && old.patientPhone && phoneKey(old.patientPhone) === phoneKey(d.phone)) {
        await prisma.diagnosticOnlinePayment.update({
          where: { id: old.id },
          data: { status: "PENDING", amount: d.amount, senderNo: d.senderNo || null, rejectReason: null, verifiedAt: null, verifiedBy: null },
        });
        return NextResponse.json({ success: true, resubmitted: true });
      }
      return NextResponse.json({ message: old?.status === "VERIFIED" ? "Ei TrxID verify hoye geche" : "Ei TrxID age-i submit kora hoyeche" }, { status: 409 });
    }
    console.error("portal pay:", e);
    return NextResponse.json({ message: "Submit hoyni" }, { status: 500 });
  }
  return NextResponse.json({ success: true });
}
