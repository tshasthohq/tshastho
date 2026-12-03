export const DEFAULT_PLANS = [
  { code: 'STARTER', name: 'Starter', description: 'Small clinic: 1 branch', priceMonthly: 1999, priceYearly: 19990, maxBranches: 1, maxDoctors: 10, maxStaff: 10, sortOrder: 1 },
  { code: 'GROWTH', name: 'Growth', description: 'Growing hospital: up to 5 branches', priceMonthly: 4999, priceYearly: 49990, maxBranches: 5, maxDoctors: 50, maxStaff: 50, sortOrder: 2 },
  { code: 'ENTERPRISE', name: 'Enterprise', description: 'Hospital group: unlimited', priceMonthly: 14999, priceYearly: 149990, maxBranches: -1, maxDoctors: -1, maxStaff: -1, sortOrder: 3 },
];

/** -1 means unlimited */
export const isUnlimited = (n: number) => n < 0;
