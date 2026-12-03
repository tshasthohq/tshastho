import { prisma } from "@/lib/prisma";

export const DEFAULT_DELIVERY_FEE = 60;
export const DELIVERY_FEE_PER_PHARMACY = DEFAULT_DELIVERY_FEE; // kept for older imports
export const MAX_DELIVERY_FEE = 2000;
const KEY = "delivery_fee_per_pharmacy";

let cache: { at: number; fee: number } | null = null;

export async function getDeliveryFee(): Promise<number> {
  if (cache && Date.now() - cache.at < 15000) return cache.fee;
  const row = await prisma.systemSetting.findUnique({ where: { key: KEY } });
  const n = row ? Number(row.value) : NaN;
  const fee = Number.isFinite(n) && n >= 0 && n <= MAX_DELIVERY_FEE ? n : DEFAULT_DELIVERY_FEE;
  cache = { at: Date.now(), fee };
  return fee;
}

export async function saveDeliveryFee(fee: number) {
  await prisma.systemSetting.upsert({
    where: { key: KEY },
    update: { value: String(fee) },
    create: { key: KEY, value: String(fee) },
  });
  cache = { at: Date.now(), fee };
}
