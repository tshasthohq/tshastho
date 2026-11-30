export const ROLE_LABEL: Record<string, string> = {
  MANAGER: "Manager",
  RECEPTIONIST: "Receptionist",
  TECHNICIAN: "Lab Technician",
  PATHOLOGIST: "Pathologist",
  RADIOLOGIST: "Radiologist",
  ACCOUNTANT: "Accountant",
  SAMPLE_COLLECTOR: "Sample Collector",
};

export const PERMS = [
  { key: "orders.view", label: "Order dekha", group: "Orders" },
  { key: "orders.create", label: "Notun order / patient", group: "Orders" },
  { key: "orders.edit", label: "Order edit / cancel", group: "Orders" },
  { key: "payments.take", label: "Payment / refund nea", group: "Orders" },
  { key: "sample.collect", label: "Sample collect", group: "Lab" },
  { key: "lab.enter", label: "Result entry", group: "Lab" },
  { key: "lab.verify", label: "Result verify / amend", group: "Lab" },
  { key: "report.print", label: "Report print", group: "Report" },
  { key: "report.deliver", label: "Report share / deliver", group: "Report" },
  { key: "referrers.manage", label: "Doctor / Agent edit", group: "Setup" },
  { key: "hr.manage", label: "Branch HR (attendance / leave)", group: "HR" },
] as const;

const ALL = PERMS.map((p) => p.key as string);
const PATH = ["orders.view", "lab.enter", "lab.verify", "report.print"];

export const ROLE_DEFAULTS: Record<string, string[]> = {
  MANAGER: ALL,
  RECEPTIONIST: ["orders.view", "orders.create", "orders.edit", "payments.take", "report.print", "report.deliver", "referrers.manage"],
  SAMPLE_COLLECTOR: ["orders.view", "sample.collect"],
  TECHNICIAN: ["orders.view", "sample.collect", "lab.enter", "report.print"],
  PATHOLOGIST: PATH,
  RADIOLOGIST: PATH,
  ACCOUNTANT: ["orders.view", "payments.take"],
};

// overrides = { allow?: string[]; deny?: string[] } (per-person). deny > allow > role default
export function staffCan(role: string, overrides: any, perm: string): boolean {
  const o = overrides && typeof overrides === "object" ? overrides : {};
  if (Array.isArray(o.deny) && o.deny.includes(perm)) return false;
  if (Array.isArray(o.allow) && o.allow.includes(perm)) return true;
  return (ROLE_DEFAULTS[role] ?? []).includes(perm);
}

export function staffPerms(role: string, overrides: any): string[] {
  return ALL.filter((p) => staffCan(role, overrides, p));
}
