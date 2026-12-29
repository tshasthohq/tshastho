import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { diagCtx } from "@/lib/diagnostic/api";
import { hrCtx } from "@/lib/diagnostic/hrAccess";
import { writeAudit } from "@/lib/diagnostic/audit";
import { hashPassword, hashPin } from "@/lib/auth/password";
import { ROLE_LABEL, PERMS, ROLE_DEFAULTS, staffPerms, DEPARTMENTS, DEPT_KEYS, ACCOUNT_PRESETS, staffDepartments } from "@/lib/diagnostic/perms";
import { bdPhone, PHONE_MSG } from "@/lib/diagnostic/phone";

const ROLES = Object.keys(ROLE_LABEL) as [string, ...string[]];

export async function GET() {
  const c = await hrCtx();
  if (c.error) return c.error;
  const rows = await prisma.diagnosticStaff.findMany({ relationLoadStrategy: "join",
    where: { diagnosticId: c.diagnostic.id, ...(c.scopeBranch ? { branchId: c.scopeBranch } : {}) },
    include: { user: { select: { name: true, email: true, phone: true, status: true } } },
    orderBy: { createdAt: "desc" },
  });
  // v17: dropdown-e sob purano custom role — metadata + purano staff-er gaye thaka naam
  const savedRoles: any[] = Array.isArray((c.diagnostic.metadata as any)?.customRoles) ? (c.diagnostic.metadata as any).customRoles : [];
  const roleMap = new Map<string, any>();
  for (const r of savedRoles) if (r?.name) roleMap.set(String(r.name).toLowerCase(), r);
  for (const r of rows) {
    const nm = (r.permissions as any)?.customRoleName;
    if (nm && !roleMap.has(String(nm).toLowerCase()))
      roleMap.set(String(nm).toLowerCase(), { id: `cr_old_${r.id}`, name: nm,
        perms: staffPerms(String(r.role), r.permissions), departments: staffDepartments(r.permissions) });
  }
  return NextResponse.json({
    success: true,
    staff: rows.map((r) => ({
      id: r.id, name: r.user.name, email: r.user.email, phone: r.user.phone,
      role: String(r.role), isActive: r.isActive,
      departments: staffDepartments(r.permissions),
      customRoleName: (r.permissions as any)?.customRoleName ?? null,
      hasPin: !!(r.permissions as any)?.pinHash,
      perms: staffPerms(String(r.role), r.permissions), createdAt: r.createdAt.toISOString(),
    })),
    roles: ROLE_LABEL, perms: PERMS, defaults: ROLE_DEFAULTS,
    departments: DEPARTMENTS, presets: ACCOUNT_PRESETS,
    customRoles: Array.from(roleMap.values()),
  }, { headers: { "Cache-Control": "no-store" } });
}

const schema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().toLowerCase().email(),
  phone: z.string().trim().max(20).optional(),
  password: z.string().min(8).max(100),
  role: z.enum(ROLES),
  departments: z.array(z.enum(DEPT_KEYS as [string, ...string[]])).max(5).optional(),
  customRoleName: z.string().trim().max(60).optional(),
  customPerms: z.array(z.string().max(40)).max(30).optional(),
  pin: z.string().regex(/^\d{4}$/, "PIN 4 digit hote hobe").optional(),
});

export async function POST(req: Request) {
  const c = await diagCtx(true);
  if (c.error) return c.error;
  const p = schema.safeParse(await req.json().catch(() => ({})));
  if (!p.success) {
    const f = String(p.error.issues[0]?.path?.[0] ?? "");
    const msg = f === "name" ? "Naam din (min 2 okkhor)" : f === "email" ? "Sothik email din" : f === "password" ? "Password min 8 okkhor din" : f === "role" ? "Role select korun" : "Naam, valid email, role ar min 8 okkhorer password din";
    return NextResponse.json({ message: msg }, { status: 400 });
  }
  const d = p.data;
  const phone = bdPhone(d.phone);
  if (phone === undefined) return NextResponse.json({ message: PHONE_MSG }, { status: 400 });
  d.phone = phone ?? undefined;
  let hash: string, pinHash: string | undefined;
  try {
    hash = await hashPassword(d.password);
    pinHash = d.pin ? await hashPin(d.pin) : undefined;
  } catch {
    return NextResponse.json({ message: "Password min 8 okkhor, PIN 4 digit din" }, { status: 400 });
  }
  try {
    const staff = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: { name: d.name, email: d.email, phone: d.phone || null, password: hash, role: "DIAGNOSTIC_STAFF" as any, status: "APPROVED" as any, isVerified: true },
      });
      const st = await tx.diagnosticStaff.create({
        data: { diagnosticId: c.diagnostic.id, userId: user.id, role: d.role as any,
          permissions: {
            ...(d.departments?.length ? { departments: d.departments } : {}),
            ...(d.customRoleName ? { customRoleName: d.customRoleName } : {}),
            ...(d.customPerms ? { customPerms: d.customPerms.filter((p) => PERMS.some((x) => x.key === p)) } : {}),
            ...(pinHash ? { pinHash } : {}),
          } as any },
      });
      // v16: notun custom role naam dile dropdown-er jonno save-o hobe
      if (d.customRoleName) {
        const diag = await tx.diagnostic.findUnique({ where: { id: c.diagnostic.id }, select: { metadata: true } });
        const md: any = { ...((diag?.metadata as any) ?? {}) };
        const roles: any[] = Array.isArray(md.customRoles) ? md.customRoles : [];
        const perms = (d.customPerms ?? ROLE_DEFAULTS[d.role] ?? []).filter((p) => PERMS.some((x) => x.key === p));
        md.customRoles = [...roles.filter((r) => String(r.name).toLowerCase() !== d.customRoleName!.toLowerCase()),
          { id: `cr_${Date.now()}`, name: d.customRoleName, perms, departments: d.departments ?? [] }];
        await tx.diagnostic.update({ where: { id: c.diagnostic.id }, data: { metadata: md } });
      }
      await writeAudit(tx, {
        diagnosticId: c.diagnostic.id, entity: "STAFF", entityId: st.id,
        entityLabel: `${d.name} (${ROLE_LABEL[d.role]})`, action: "CREATE", user: c.user,
      });
      return st;
    }, { maxWait: 10000, timeout: 20000 });
    return NextResponse.json({ success: true, id: staff.id, staff: {
      id: staff.id, name: d.name, email: d.email, phone: d.phone || null, role: d.role, isActive: true,
      departments: d.departments ?? [], customRoleName: d.customRoleName ?? null, hasPin: !!pinHash,
      perms: staffPerms(d.role, staff.permissions), createdAt: new Date().toISOString(),
    } }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (e: any) {
    if (e?.code === "P2002") return NextResponse.json({ message: "Ei email/phone diye agei account ache — onno email dao" }, { status: 409 });
    console.error("staff create failed", e);
    return NextResponse.json({ message: "Staff create hoyni — abar try koro" }, { status: 500 });
  }
}
