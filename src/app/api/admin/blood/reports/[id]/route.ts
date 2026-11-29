import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth/guards";

export const dynamic = "force-dynamic";
const ACTIONS = ["DISMISS", "RESOLVE", "CANCEL_REQUEST", "PAUSE_DONOR"];

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireRole(["SUPER_ADMIN"]);
  if (auth.error) return auth.error;
  const { id } = await params;
  try {
    const { action } = await req.json().catch(() => ({ action: "" }));
    if (!ACTIONS.includes(action)) return NextResponse.json({ error: "Invalid action" }, { status: 400 });

    const report = await prisma.bloodReport.findUnique({ where: { id } });
    if (!report) return NextResponse.json({ error: "Report not found" }, { status: 404 });
    if (report.status !== "OPEN") return NextResponse.json({ error: "Already handled" }, { status: 409 });
    if (action === "CANCEL_REQUEST" && report.targetType !== "REQUEST")
      return NextResponse.json({ error: "Not a request report" }, { status: 400 });
    if (action === "PAUSE_DONOR" && report.targetType !== "DONOR")
      return NextResponse.json({ error: "Not a donor report" }, { status: 400 });

    const adminId = (auth as unknown as { user?: { id?: string } }).user?.id ?? null;
    const now = new Date();

    if (action === "CANCEL_REQUEST") {
      const request = await prisma.bloodRequest.findUnique({
        where: { id: report.targetId },
        select: { requesterId: true, status: true },
      });
      if (request && (request.status === "OPEN" || request.status === "MATCHED")) {
        await prisma.bloodRequest.update({ where: { id: report.targetId }, data: { status: "CANCELLED" } });
        await prisma.notification.create({
          data: {
            userId: request.requesterId,
            title: "Blood request cancelled",
            message: "Your blood request was cancelled by our team after a report. Please contact support if you think this is a mistake.",
            type: "alert",
            category: "BLOOD_ALERT",
            link: "/blood-bank/me",
          },
        });
      }
    }
    if (action === "PAUSE_DONOR") {
      await prisma.bloodDonor.updateMany({ where: { id: report.targetId }, data: { isAvailable: false, suspended: true, suspendedReason: "Admin moderation" } });
    }

    if (action === "DISMISS") {
      await prisma.bloodReport.update({ where: { id }, data: { status: "DISMISSED", resolvedById: adminId, resolvedAt: now } });
    } else {
      await prisma.bloodReport.updateMany({
        where: { targetType: report.targetType, targetId: report.targetId, status: "OPEN" },
        data: { status: "RESOLVED", resolvedById: adminId, resolvedAt: now },
      });
    }
    return NextResponse.json({ success: true });
  } catch (e) {
    console.error("[ADMIN_BLOOD_REPORT_PATCH]", e);
    return NextResponse.json({ error: "Failed to update report" }, { status: 500 });
  }
}
