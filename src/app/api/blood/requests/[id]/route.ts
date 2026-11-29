import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth/user";

export const dynamic = "force-dynamic";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;

  try {
    const { status } = await req.json();
    if (status !== "FULFILLED" && status !== "CANCELLED")
      return NextResponse.json({ error: "Invalid status" }, { status: 400 });

    const request = await prisma.bloodRequest.findUnique({
      where: { id },
      select: { requesterId: true, status: true },
    });
    if (!request) return NextResponse.json({ error: "Request not found" }, { status: 404 });
    if (request.requesterId !== user.id && user.role !== "SUPER_ADMIN")
      return NextResponse.json({ error: "Not allowed" }, { status: 403 });
    if (request.status !== "OPEN" && request.status !== "MATCHED")
      return NextResponse.json({ error: "Request is already closed" }, { status: 400 });

    if (status === "FULFILLED") {
      const accepted = await prisma.bloodRequestResponse.findMany({ where: { requestId: id, status: "ACCEPTED" }, select: { donorId: true } });
      await prisma.$transaction([
        prisma.bloodRequest.update({ where: { id }, data: { status } }),
      ]);
      try {
        const donors = await prisma.bloodDonor.findMany({
          where: { id: { in: accepted.map((r) => r.donorId) } },
          select: { userId: true },
        });
        if (donors.length) {
          await prisma.notification.createMany({
            data: donors.map((d) => ({
              userId: d.userId,
              title: "Blood request fulfilled",
              message: "The request you accepted has been fulfilled. If you donated, tap 'I donated today' on your blood profile to record it.",
              type: "info",
              category: "BLOOD_ALERT",
              link: "/blood-bank/me",
            })),
          });
        }
      } catch (e) {
        console.error("[BLOOD_FULFILL_NOTIFY]", e);
      }

    } else {
      await prisma.bloodRequest.update({ where: { id }, data: { status } });
    }

    if (status === "CANCELLED" && user.role === "SUPER_ADMIN" && request.requesterId !== user.id) {
      await prisma.notification.create({
        data: {
          userId: request.requesterId,
          title: "Blood request cancelled",
          message: "Your blood request was cancelled by our team because it did not meet our guidelines. Please contact support if you think this is a mistake.",
          type: "alert",
          category: "BLOOD_ALERT",
          link: "/blood-bank/me",
        },
      });
    }

    return NextResponse.json({ success: true, status });
  } catch (e) {
    console.error("[BLOOD_REQ_PATCH]", e);
    return NextResponse.json({ error: "Failed to update request" }, { status: 500 });
  }
}
