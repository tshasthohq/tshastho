export const ROLE_LABEL: Record<string, string> = {
  ADMIN: "Admin",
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
  ADMIN: ALL,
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
  // Custom role: owner banano permission list thakle setai base
  if (Array.isArray(o.customPerms)) return o.customPerms.includes(perm);
  return (ROLE_DEFAULTS[role] ?? []).includes(perm);
}

// ===== v14 Department account + Reporting account =====
export const DEPARTMENTS = [
  { key: "LAB", label: "Lab", hint: "Sudhu lab test, sample, result" },
  { key: "ULTRASOUND", label: "Ultrasound", hint: "USG / Doppler / Echo" },
  { key: "XRAY_ECG", label: "X-Ray / ECG", hint: "X-Ray, ECG, imaging" },
  { key: "REPORTING", label: "Reporting (Echo+USG+X-Ray)", hint: "Ek computer-e sob report, doctor change" },
  { key: "RECEPTION", label: "Reception", hint: "Order, payment, due, delivery" },
] as const;
export const DEPT_KEYS = DEPARTMENTS.map((d) => d.key as string);

export const ACCOUNT_PRESETS: Record<string, { label: string; role: string; departments: string[]; perms: string[] }> = {
  LAB_ACCOUNT: { label: "Lab Account", role: "TECHNICIAN", departments: ["LAB"], perms: ["orders.view","sample.collect","lab.enter","report.print"] },
  ULTRASOUND_ACCOUNT: { label: "Ultrasound Account", role: "TECHNICIAN", departments: ["ULTRASOUND"], perms: ["orders.view","lab.enter","report.print"] },
  XRAY_ACCOUNT: { label: "X-Ray / ECG Account", role: "TECHNICIAN", departments: ["XRAY_ECG"], perms: ["orders.view","lab.enter","report.print"] },
  REPORTING_ACCOUNT: { label: "Reporting Account (Echo+USG+X-Ray)", role: "RADIOLOGIST", departments: ["REPORTING","ULTRASOUND","XRAY_ECG"], perms: ["orders.view","lab.enter","lab.verify","report.print","report.deliver"] },
  RECEPTION_ACCOUNT: { label: "Reception Account", role: "RECEPTIONIST", departments: ["RECEPTION"], perms: ["orders.view","orders.create","orders.edit","payments.take","report.print","report.deliver","referrers.manage"] },
};

// Staff-er department scope. Khali = sob department (purano staff, owner)
export function staffDepartments(overrides: any): string[] {
  const o = overrides && typeof overrides === "object" ? overrides : {};
  return Array.isArray(o.departments) ? o.departments.filter((d: any) => DEPT_KEYS.includes(d)) : [];
}
export function canAccessDept(overrides: any, dept: string): boolean {
  const ds = staffDepartments(overrides);
  if (!ds.length) return true;
  if (ds.includes(dept)) return true;
  // Reporting account Echo/USG/X-Ray sob dekhbe
  if (ds.includes("REPORTING") && ["ULTRASOUND","XRAY_ECG"].includes(dept)) return true;
  return false;
}
// Test naam / department naam theke department chena
export function deptOfTest(testName: string, deptName?: string | null): string {
  const s = `${deptName ?? ""} ${testName ?? ""}`.toLowerCase();
  if (/echo|ultrasound|usg|doppler|sonogram|sonolog/.test(s)) return "ULTRASOUND";
  if (/x-?ray|ecg|e\.c\.g|ct scan|mri|mammogram|imaging|radiolog/.test(s)) return "XRAY_ECG";
  return "LAB";
}

export function staffPerms(role: string, overrides: any): string[] {
  return ALL.filter((p) => staffCan(role, overrides, p));
}
