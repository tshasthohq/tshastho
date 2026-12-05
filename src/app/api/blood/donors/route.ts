import { limitByIp } from "@/lib/blood-rate-limit";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { screenDonor } from "@/lib/blood-screening";
import { getCurrentUser } from "@/lib/auth/user";
import { parseGroup, eligibleWhere, clean } from "@/lib/blood";

export const dynamic = "force-dynamic";
const PAGE = 20;

export async function GET(req: Request) {
  const lim = limitByIp(req, "blood-donors", 60, 60_000);
  if (!lim.ok) return NextResponse.json({ error: "Too many requests. Please slow down." }, { status: 429, headers: { "Retry-After": String(lim.retryAfter) } });
  try {
    const sp = new URL(req.url).searchParams;
    const group = parseGroup(sp.get("bloodGroup"));
    const district = clean(sp.get("district"));
    const upazila = clean(sp.get("upazila"));
    const page = Math.max(1, Number(sp.get("page")) || 1);

    const where = {
      ...eligibleWhere(),
      ...(group ? { bloodGroup: group } : {}),
      ...(district ? { district } : {}),
      ...(upazila ? { upazila } : {}),
    };

    const [rows, total] = await Promise.all([
      prisma.bloodDonor.findMany({
        where,
        select: {
          id: true, bloodGroup: true, district: true, upazila: true, area: true,
          totalDonations: true, verified: true, lastDonationDate: true,
          user: { select: { name: true } },
        },
        orderBy: [{ verified: "desc" }, { totalDonations: "desc" }],
        skip: (page - 1) * PAGE,
        take: PAGE,
      }),
      prisma.bloodDonor.count({ where }),
    ]);

    const donors = rows.map((d) => ({
      id: d.id,
      name: (d.user?.name || "Donor").split(" ")[0],
      bloodGroup: d.bloodGroup,
      district: d.district,
      upazila: d.upazila,
      area: d.area,
      totalDonations: d.totalDonations,
      verified: d.verified,
    }));

    return NextResponse.json(
      { donors, total, page, pages: Math.ceil(total / PAGE) },
      { headers: { "Cache-Control": "public, s-maxage=30, stale-while-revalidate=60" } }
    );
  } catch (e) {
    console.error("[BLOOD_DONORS_GET]", e);
    return NextResponse.json({ error: "Failed to load donors" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const b = await req.json();
    const bloodGroup = parseGroup(b.bloodGroup);
    const division = clean(b.division);
    const district = clean(b.district);
    const gender = b.gender === "FEMALE" ? "FEMALE" : b.gender === "MALE" ? "MALE" : null;

    if (!bloodGroup || !division || !district || !gender)
      return NextResponse.json({ error: "Blood group, gender, division and district are required" }, { status: 400 });

    let lastDonationDate: Date | null = null;
    if (b.lastDonationDate) {
      lastDonationDate = new Date(b.lastDonationDate);
      if (isNaN(+lastDonationDate) || +lastDonationDate > Date.now())
        return NextResponse.json({ error: "Invalid last donation date" }, { status: 400 });
    }

    const data = {
      bloodGroup, gender, division, district,
      upazila: clean(b.upazila) || null,
      area: clean(b.area) || null,
      lastDonationDate,
      isAvailable: b.isAvailable !== false,
      showPhone: b.showPhone === true,
    };

    const existing = await prisma.bloodDonor.findUnique({
      where: { userId: user.id },
      select: { bloodGroup: true, lastDonationDate: true, suspended: true, deferUntil: true },
    });
    if (existing) {
      if (existing.bloodGroup !== bloodGroup)
        return NextResponse.json({ error: "Blood group cannot be changed after registration. Contact support if it was a mistake." }, { status: 409 });
      if (existing.lastDonationDate && (!lastDonationDate || +lastDonationDate < +existing.lastDonationDate))
        return NextResponse.json({ error: "Last donation date cannot be moved earlier." }, { status: 400 });
    }

    if (!existing && b.eligibleDeclared !== true)
      return NextResponse.json({ error: "Please confirm you meet the donor requirements" }, { status: 400 });

    const extra: { screenedAt?: Date; deferUntil?: Date | null } = {};
    let deferred: { until: Date } | null = null;
    if ((b.screening !== undefined || !existing) && !(existing?.deferUntil && existing.deferUntil.getTime() > Date.now())) {
      const sc = screenDonor(b.screening);
      if (sc.status === "invalid")
        return NextResponse.json({ error: "Please answer the health screening questions" }, { status: 400 });
      extra.screenedAt = new Date();
      if (sc.status === "defer") {
        extra.deferUntil = sc.until;
        data.isAvailable = false;
        deferred = { until: sc.until };
      } else {
        extra.deferUntil = null;
      }
    } else if (existing?.deferUntil && existing.deferUntil.getTime() > Date.now()) {
      data.isAvailable = false;
    }
    if (existing?.suspended) data.isAvailable = false;
    const team = typeof b.team === "string" ? b.team.trim().replace(/\s+/g, " ").slice(0, 40) : "";
    const src = typeof b.src === "string" && /^[a-z0-9_-]{1,20}$/.test(b.src) ? b.src : null;
    let refId: string | null = null;
    if (!existing && typeof b.ref === "string" && b.ref.length > 0 && b.ref.length <= 40) {
      const r = await prisma.bloodDonor.findUnique({ where: { id: b.ref }, select: { id: true, userId: true } });
      if (r && r.userId !== user.id) refId = r.id;
    }
    const donor = await prisma.bloodDonor.upsert({
      where: { userId: user.id },
      create: { userId: user.id, ...data, ...extra, ...(team ? { team } : {}), ...(refId ? { referredById: refId } : {}), ...(src && !existing ? { signupSource: src } : {}) },
      update: { ...data, ...extra, ...(team ? { team } : {}) },
      select: { id: true, bloodGroup: true, isAvailable: true, verified: true },
    });
    return NextResponse.json({ success: true, donor, deferred });
  } catch (e) {
    console.error("[BLOOD_DONOR_POST]", e);
    return NextResponse.json({ error: "Failed to save donor profile" }, { status: 500 });
  }
}
