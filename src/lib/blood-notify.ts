import { prisma } from "@/lib/prisma";
import { MILESTONES } from "@/lib/blood-milestones";

// Call after a verified donation was counted. Never throws into the caller's flow if awaited with .catch.
export async function notifyVerified(donorId: string) {
  const d = await prisma.bloodDonor.findUnique({ where: { id: donorId }, select: { userId: true, verifiedDonations: true } });
  if (!d) return;
  const n = d.verifiedDonations;
  const hit = MILESTONES.find((m) => m.n === n);
  const next = MILESTONES.find((m) => m.n > n);
  let title = "Donation recorded";
  let message = "Thank you for donating blood. You are a hero!";
  if (hit) {
    title = `You reached ${hit.label}!`;
    message = hit.n === 5 ? "Congratulations! Open your donor card to claim your Bronze Hero gift." : "Thank you for your life-saving donations.";
  } else if (next) {
    const left = next.n - n;
    message = `Only ${left} more verified donation${left === 1 ? "" : "s"} to reach ${next.label}.`;
  }
  await prisma.notification.create({
    data: { userId: d.userId, title, message, type: "info", category: "BLOOD_MILESTONE", link: "/blood-bank/me/card" },
  });
  try {
    const { sendPush } = await import("@/lib/push");
    await sendPush(d.userId, { title, body: message, url: "/blood-bank/me/card", tag: "blood-milestone" });
  } catch {
    /* push is best-effort */
  }
}
