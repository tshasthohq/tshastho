import { prisma } from "@/lib/prisma";

export const DOCTOR_SUB_KEY = "doctor_subscription_enforced";

/** Super admin toggle. Default OFF = every doctor has full free access. */
export async function doctorSubscriptionEnforced(): Promise<boolean> {
  try {
    const s = await prisma.systemSetting.findUnique({ where: { key: DOCTOR_SUB_KEY } });
    return s?.value === "true";
  } catch {
    return false;
  }
}

/**
 * Single gate for paid doctor features (prescription etc).
 * While the toggle is OFF everyone is allowed. When ON, a doctor needs an
 * active subscription (plan/payment system is added later; until then ON means locked).
 */
export async function doctorAccess(_doctorId: string): Promise<{ allowed: boolean; reason?: "SUBSCRIPTION_REQUIRED" }> {
  if (!(await doctorSubscriptionEnforced())) return { allowed: true };
  return { allowed: false, reason: "SUBSCRIPTION_REQUIRED" };
}
