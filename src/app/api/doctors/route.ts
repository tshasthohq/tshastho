import { NextResponse } from 'next/server';
import { PUBLIC_CACHE } from "@/lib/cache";
import { prisma } from '@/lib/prisma';
import {
  withConsistentFees, canonicalSpecialty, specialtyVariants,
  findSpecialtyInText, isBookableDoctor,
} from '@/lib/doctor-seo';
import { doctorTitleName, doctorDegreesLine, doctorDesignation } from '@/lib/doctor-name';
import {
  DIVISIONS, DISTRICTS, canonicalDistrictSlug, canonicalDivisionSlug,
  districtBySlug, divisionBySlug,
  districtNameVariants, extractDistrictSlug, doctorDistrictSlug,
  locationTier,
} from '@/lib/doctor-location';

// Public doctor directory / booking list.
// - mode=booking: ONLY claimed + KYC-VERIFIED (bookable) doctors.
// - online=true: only bookable + onlineAvailable (a directory listing
//   can never promise a video visit).
// - city/district/division: canonical doctorDistrictSlug() equality
//   (chamber/hospital wins over profile) — identical to tiering,
//   facets and district landing. Unknown city value = area text search.
// - specialty: canonical variants (EN + Bangla), not a raw substring.
// - q: Bangla/English specialty + district terms inside the text map to
//   the same variant conditions ("হৃদরোগের ডাক্তার ঢাকা" = cardiology
//   AND Dhaka when nothing else is in the query).
// - near=<district slug/EN/BN>: fetch-all-then-sort (directory is ~759
//   rows) by location tier (0 divisional city, 1 own district, 2 same
//   division, 3 rest, 4 unknown), then bookable, rating, experience.
//   Without near, pagination stays in the DB.
// - facets=1: district/division counts over the public where (mode and
//   non-location filters applied, location filters excluded so the
//   filter list itself never collapses).
// Response shape preserved: { success, doctors, count, total, page,
// pages } (+ facets when requested; doctors gain districtSlug,
// divisionSlug, district/division names and tier).

const contains = (v: string) => ({ contains: v, mode: 'insensitive' as const });
const equals = (v: string) => ({ equals: v, mode: 'insensitive' as const });

// v4 root fix: NO SQL district matching. City/district/division/q-
// district all filter in JS on doctorDistrictSlug() — the same
// canonical slug used for tiering, facets and district landing — so
// section total == city-filter total == district count, always.

/** Canonical specialty match: every EN/BN variant, primary + relation. */
function specialtyWhere(slug: string): any {
  const variants = specialtyVariants(slug);
  // English variants equal-match (same exact rule as the specialty
  // landing pages, so API total == landing count; substring "medicine"
  // would swallow Emergency Medicine, "ent" would hit "mental").
  // Bangla variants substring-match ("কার্ডিওলজি বিশেষজ্ঞ" stored text).
  const match = (v: string) => (/[\u0980-\u09ff]/.test(v) ? contains(v) : equals(v));
  return {
    OR: variants.flatMap((v) => [
      { specialty: match(v) },
      { specialties: { some: { name: match(v) } } },
    ]),
  };
}

export async function GET(req: Request) {
  const url = new URL(req.url);
  const q = (url.searchParams.get('q') || '').trim();
  const specialty = (url.searchParams.get('specialty') || '').trim();
  const city = (url.searchParams.get('city') || '').trim();
  const districtParam = (url.searchParams.get('district') || '').trim();
  const divisionParam = (url.searchParams.get('division') || '').trim();
  const nearParam = (url.searchParams.get('near') || '').trim();
  const nearSlug = nearParam
    ? canonicalDistrictSlug(nearParam) || extractDistrictSlug(nearParam)
    : null;
  const online = url.searchParams.get('online') === 'true';
  const minFee = url.searchParams.get('minFee');
  const maxFee = url.searchParams.get('maxFee');
  const sort = url.searchParams.get('sort') || 'rating';
  const limit = Math.max(1, Math.min(Number(url.searchParams.get('limit') || 50) || 50, 100));
  const lite = url.searchParams.get('lite') === '1';
  const facetsWanted = url.searchParams.get('facets') === '1';
  const page = Math.max(1, Number(url.searchParams.get('page')) || 1);

  const mode = url.searchParams.get('mode') || 'all';
  const registeredCond = { user: { isActive: true, role: 'DOCTOR' } };
  const directoryCond = { claimStatus: { in: ['UNCLAIMED', 'PENDING'] as any } };
  // Bookable = claimed (with a user) + KYC VERIFIED + active doctor user.
  // Same rule as isBookableDoctor() in doctor-seo, expressed for Prisma.
  const bookableCond = {
    claimStatus: 'CLAIMED' as any,
    userId: { not: null },
    verificationStatus: 'VERIFIED' as any,
    user: { isActive: true, role: 'DOCTOR' as any },
  };

  const baseAnd: any[] = [
    mode === 'booking'
      ? bookableCond
      : mode === 'directory'
        ? directoryCond
        : { OR: [registeredCond, directoryCond] },
  ];
  const filterAnd: any[] = [];   // non-location filters (facets keep these)
  const locationSlugs: string[] = []; // canonical district must equal each
  let locationDivision: string | null = null;
  const areaRaws: string[] = []; // unknown place text (area search)
  let qPredicate: ((d: any, slug: string | null) => boolean) | null = null;

  if (online) filterAnd.push(bookableCond, { onlineAvailable: true });

  if (q) {
    const specHit = findSpecialtyInText(q);
    const distSlug = extractDistrictSlug(q);
    const generic = new Set([
      'doctor', 'doctors', 'specialist', 'specialists', 'in', 'at', 'the',
      'dr', 'best', 'near', 'me', 'ডাক্তার', 'বিশেষজ্ঞ', 'চিকিৎসক', 'এর',
      'র', 'তে', 'জেলা', 'বিভাগ', 'সেরা', 'ভালো', 'ের', 'য়ে', 'য়', 'ে', 'কে',
    ]);
    // Leftover text after removing the mapped specialty/district terms
    // and generic words: if nothing meaningful remains, the query IS
    // "specialty in district" and must AND, not OR.
    let leftover = ` ${q.toLowerCase()} `;
    if (specHit) {
      for (const v of [specHit.matched, ...specialtyVariants(specHit.slug)]) {
        leftover = leftover.split(v.toLowerCase()).join(' ');
      }
    }
    if (distSlug) {
      for (const v of districtNameVariants(distSlug)) {
        leftover = leftover.split(v.toLowerCase()).join(' ');
      }
    }
    const leftoverTokens = leftover
      .replace(/[^\p{L}\p{N}\s-]/gu, ' ')
      .split(/\s+/)
      .filter((t) => t && !generic.has(t));
    if ((specHit || distSlug) && leftoverTokens.length === 0) {
      if (specHit) filterAnd.push(specialtyWhere(specHit.slug));
      if (distSlug) locationSlugs.push(distSlug);
    } else {
      const needle = q.toLowerCase();
      const specSlug = specHit?.slug;
      qPredicate = (d: any, slug: string | null) =>
        [d.user?.name, d.fullName, d.specialty, d.licenseNumber,
         ...(d.specialties || []).map((x: any) => x?.name)]
          .some((v: any) => String(v || "").toLowerCase().includes(needle)) ||
        (!!specSlug && (canonicalSpecialty(d.specialty).slug === specSlug ||
          (d.specialties || []).some((x: any) => canonicalSpecialty(x?.name).slug === specSlug))) ||
        (!!distSlug && slug === distSlug);
    }
  }

  if (specialty) {
    const term = canonicalSpecialty(specialty);
    const hit = !term.junk ? term.slug : findSpecialtyInText(specialty)?.slug;
    filterAnd.push(
      hit && specialtyVariants(hit).length
        ? specialtyWhere(hit)
        : {
            OR: [
              { specialty: contains(specialty) },
              { specialties: { some: { name: contains(specialty) } } },
            ],
          }
    );
  }

  const hospital = (url.searchParams.get('hospital') || '').trim();
  if (hospital) {
    filterAnd.push({
      OR: [
        { hospitalAffiliation: contains(hospital) },
        { chamberAddress: contains(hospital) },
        {
          chambers: {
            some: {
              isActive: true,
              OR: [
                { name: contains(hospital) },
                { address: contains(hospital) },
                { area: contains(hospital) },
                { city: contains(hospital) },
              ],
            },
          },
        },
      ],
    });
  }

  const gender = (url.searchParams.get('gender') || '').toUpperCase();
  if (['MALE', 'FEMALE', 'OTHER'].includes(gender)) filterAnd.push({ gender });
  const minExp = Number(url.searchParams.get('minExp'));
  if (minExp > 0) filterAnd.push({ experience: { gte: minExp } });
  const minRating = Number(url.searchParams.get('minRating'));
  if (minRating > 0) filterAnd.push({ averageRating: { gte: minRating } });
  if (minFee || maxFee) {
    const fee: any = {};
    if (minFee) fee.gte = Number(minFee);
    if (maxFee) fee.lte = Number(maxFee);
    filterAnd.push({ consultationFee: fee });
  }

  for (const raw of [districtParam, city]) {
    if (!raw) continue;
    const slug = canonicalDistrictSlug(raw);
    if (slug) locationSlugs.push(slug); else areaRaws.push(raw);
  }
  if (divisionParam) {
    locationDivision = canonicalDivisionSlug(divisionParam) || "__unknown__";
  }

  const where: any = { AND: [...baseAnd, ...filterAnd] };


  const include: any = {
    user: { select: { id: true, name: true, avatarUrl: true } },
    specialties: true,
    experiences: { select: { designation: true, hospitalName: true, isCurrent: true, startYear: true }, orderBy: { startYear: 'desc' }, take: 5 },
    chambers: { where: { isActive: true }, orderBy: { isPrimary: 'desc' } },
    ...(lite ? {} : {
      qualifications: { orderBy: { year: 'desc' }, take: 3 },
    }),
  };

  // Directory scale (~759): fetch all non-location matches, derive the
  // canonical district once per doctor, then q/location/tier/counts
  // all read that one slug. No divergent SQL path can drift again.
  const allRows = await prisma.doctor.findMany({ where, include });
  const withSlug = (allRows as any[]).map((d: any) => ({ d, slug: doctorDistrictSlug(d) }));
  const preLocation = qPredicate ? withSlug.filter(({ d, slug }) => qPredicate!(d, slug)) : withSlug;
  const areaHit = (d: any, raw: string) => {
    const n = raw.toLowerCase();
    return [d.district, d.chamberAddress, d.hospitalAffiliation,
      ...(d.chambers || []).flatMap((c: any) => [c?.name, c?.city, c?.area, c?.address])]
      .some((v: any) => String(v || "").toLowerCase().includes(n));
  };
  const matched = preLocation.filter(({ d, slug }) =>
    locationSlugs.every((s) => slug === s) &&
    (!locationDivision || districtBySlug(slug)?.divisionSlug === locationDivision) &&
    areaRaws.every((raw) => areaHit(d, raw)));
  const tierOf = (slug: string | null) => locationTier(slug, nearSlug);
  const sorted = [...matched].sort((a, b) => {
    if (nearSlug) {
      const t = tierOf(a.slug) - tierOf(b.slug);
      if (t) return t;
      const bk = Number(isBookableDoctor(b.d)) - Number(isBookableDoctor(a.d));
      if (bk) return bk;
    }
    const key = sort === 'fee_low' ? Number(a.d.consultationFee || 0) - Number(b.d.consultationFee || 0)
      : sort === 'fee_high' ? Number(b.d.consultationFee || 0) - Number(a.d.consultationFee || 0)
      : sort === 'experience' ? Number(b.d.experience || 0) - Number(a.d.experience || 0)
      : Number(b.d.averageRating || 0) - Number(a.d.averageRating || 0);
    return key || String(a.d.id).localeCompare(String(b.d.id));
  });
  const total = sorted.length;
  let tierTotals: Record<string, number> | undefined;
  if (nearSlug) {
    tierTotals = { "0": 0, "1": 0, "2": 0, "3": 0, "4": 0 };
    for (const r of sorted) tierTotals[String(tierOf(r.slug))]++;
  }
  const doctors = sorted.slice((page - 1) * limit, page * limit).map((r) => r.d);

  let facets: any = undefined;
  if (facetsWanted) {
    const districtCounts = new Map<string, number>();
    const divisionCounts = new Map<string, number>();
    let unknown = 0;
    for (const { slug } of preLocation) {
      if (!slug) { unknown++; continue; }
      districtCounts.set(slug, (districtCounts.get(slug) || 0) + 1);
      const div = districtBySlug(slug)?.divisionSlug;
      if (div) divisionCounts.set(div, (divisionCounts.get(div) || 0) + 1);
    }
    facets = {
      districts: DISTRICTS.map((d) => ({
        slug: d.slug, en: d.en, bn: d.bn, divisionSlug: d.divisionSlug,
        count: districtCounts.get(d.slug) || 0,
      })).sort((a, b) => b.count - a.count || a.en.localeCompare(b.en)),
      divisions: DIVISIONS.map((d) => ({
        slug: d.slug, en: d.en, bn: d.bn,
        divisionalCitySlug: d.divisionalCitySlug,
        count: divisionCounts.get(d.slug) || 0,
      })).sort((a, b) => b.count - a.count || a.en.localeCompare(b.en)),
      unknown,
      total: preLocation.length,
    };
  }

  const out = doctors.map((d: any) => {
    const isClaimed = d.claimStatus === 'CLAIMED' && !!d.userId;
    const districtSlug = doctorDistrictSlug(d);
    const district = districtBySlug(districtSlug);
    const division = divisionBySlug(district?.divisionSlug);
    const base: any = withConsistentFees({
      ...d,
      isClaimed,
      displayName: d.user?.name || d.fullName || 'Doctor',
      designation: doctorDesignation(d),
      displayTitle: doctorTitleName(d),
      degreesLine: doctorDegreesLine(d),
      districtSlug,
      divisionSlug: district?.divisionSlug ?? null,
      districtName: district?.en ?? null,
      districtBn: district?.bn ?? null,
      divisionName: division?.en ?? null,
      divisionBn: division?.bn ?? null,
      tier: nearParam ? locationTier(districtSlug, nearSlug) : null,
    });
    if (!isClaimed) { delete base.bookingPhone; delete base.userId; }
    return base;
  });

  return NextResponse.json(
    {
      success: true,
      doctors: out,
      count: out.length,
      total,
      page,
      pages: Math.ceil(total / limit),
      ...(tierTotals ? { tierTotals } : {}),
      ...(facets ? { facets } : {}),
    },
    { headers: url.search ? { 'Cache-Control': 'no-store' } : PUBLIC_CACHE }
  );
}
