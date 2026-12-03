// Cost price, profit, platform fee and supplier details are business data.
// Run anything through this before sending it to a patient or a visitor.
const PRIVATE_FIELDS = new Set([
  "purchasePrice",
  "costPrice",
  "totalCost",
  "netProfit",
  "profit",
  "platformFee",
  "supplier",
]);

export function withoutPrivateFields<T>(data: T): T {
  return JSON.parse(
    JSON.stringify(data, (key, value) => (PRIVATE_FIELDS.has(key) ? undefined : value)),
  ) as T;
}

// Pharmacy details that are fine to show on an order or memo.
export const PUBLIC_PHARMACY_SELECT = {
  shopName: true,
  area: true,
  city: true,
  address: true,
  phone: true,
  drugLicense: true,
  logo: true,
  vatPercent: true,
} as const;
