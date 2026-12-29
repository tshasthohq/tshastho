// Bangladesh doctor-directory location taxonomy: 8 divisions, 64 districts.
// Single source of truth for canonical district/division slugs, English +
// Bangla names, old-spelling aliases (Bogra -> Bogura, Chittagong ->
// Chattogram...), divisional cities and near-patient ranking tiers.
// Pure data + helpers: no DB, no React, safe on server and client.

export interface Division {
  slug: string;
  en: string;
  name: string; // same as en (readable alias for UI code)
  bn: string;
  /** District slug of the divisional city (tier-0 hub for `near=`). */
  divisionalCitySlug: string;
  citySlug: string; // same as divisionalCitySlug (UI alias)
  aliases: string[];
}

export interface District {
  slug: string;
  en: string;
  name: string; // same as en
  bn: string;
  divisionSlug: string;
  division: string; // same as divisionSlug
  aliases: string[];
}

// [slug, English, Bangla, divisionalCitySlug, ...aliases]
const DIVISION_ROWS: [string, string, string, string, ...string[]][] = [
  ["dhaka", "Dhaka", "ঢাকা", "dhaka"],
  ["chattogram", "Chattogram", "চট্টগ্রাম", "chattogram", "chittagong", "chattagram"],
  ["rajshahi", "Rajshahi", "রাজশাহী", "rajshahi"],
  ["khulna", "Khulna", "খুলনা", "khulna"],
  ["barishal", "Barishal", "বরিশাল", "barishal", "barisal"],
  ["sylhet", "Sylhet", "সিলেট", "sylhet", "silet"],
  ["rangpur", "Rangpur", "রংপুর", "rangpur"],
  ["mymensingh", "Mymensingh", "ময়মনসিংহ", "mymensingh", "mymensing"],
];

export const DIVISIONS: Division[] = DIVISION_ROWS.map(
  ([slug, en, bn, divisionalCitySlug, ...aliases]) => ({
    slug, en, name: en, bn, divisionalCitySlug, citySlug: divisionalCitySlug, aliases,
  })
);

// [slug, English, Bangla, divisionSlug, ...aliases]
// Old spellings / common typos merge into the one canonical slug, so a
// doctor stored as "Bogra" and a patient searching "বগুড়া" meet at bogura.
const DISTRICT_ROWS: [string, string, string, string, ...string[]][] = [
  // Dhaka division (13)
  ["dhaka", "Dhaka", "ঢাকা", "dhaka", "dacca"],
  ["faridpur", "Faridpur", "ফরিদপুর", "dhaka"],
  ["gazipur", "Gazipur", "গাজীপুর", "dhaka", "gajipur", "joydebpur"],
  ["gopalganj", "Gopalganj", "গোপালগঞ্জ", "dhaka", "gopalgonj"],
  ["kishoreganj", "Kishoreganj", "কিশোরগঞ্জ", "dhaka", "kishorganj", "kishoregonj"],
  ["madaripur", "Madaripur", "মাদারীপুর", "dhaka"],
  ["manikganj", "Manikganj", "মানিকগঞ্জ", "dhaka", "manikgonj"],
  ["munshiganj", "Munshiganj", "মুন্সীগঞ্জ", "dhaka", "munshigonj", "munshiganj sadar"],
  ["narayanganj", "Narayanganj", "নারায়ণগঞ্জ", "dhaka", "narayangonj"],
  ["narsingdi", "Narsingdi", "নরসিংদী", "dhaka", "narshingdi", "norsingdi"],
  ["rajbari", "Rajbari", "রাজবাড়ী", "dhaka"],
  ["shariatpur", "Shariatpur", "শরীয়তপুর", "dhaka", "sariatpur", "shariyatpur"],
  ["tangail", "Tangail", "টাঙ্গাইল", "dhaka"],
  // Chattogram division (11)
  ["bandarban", "Bandarban", "বান্দরবান", "chattogram", "bandorban"],
  ["brahmanbaria", "Brahmanbaria", "ব্রাহ্মণবাড়িয়া", "chattogram", "brahman baria", "b baria", "b.baria", "brammanbaria"],
  ["chandpur", "Chandpur", "চাঁদপুর", "chattogram", "chadpur"],
  ["chattogram", "Chattogram", "চট্টগ্রাম", "chattogram", "chittagong", "chattagram", "ctg"],
  ["coxs-bazar", "Cox's Bazar", "কক্সবাজার", "chattogram", "cox bazar", "coxs bazar", "cox's bazar", "cox s bazar", "coxbazar"],
  ["cumilla", "Cumilla", "কুমিল্লা", "chattogram", "comilla", "cumila"],
  ["feni", "Feni", "ফেনী", "chattogram"],
  ["khagrachhari", "Khagrachhari", "খাগড়াছড়ি", "chattogram", "khagrachari", "khagrachhori"],
  ["lakshmipur", "Lakshmipur", "লক্ষ্মীপুর", "chattogram", "laxmipur", "lakhipur", "lokshmipur"],
  ["noakhali", "Noakhali", "নোয়াখালী", "chattogram", "noakali"],
  ["rangamati", "Rangamati", "রাঙ্গামাটি", "chattogram", "rangamatti", "rangamaty"],
  // Rajshahi division (8)
  ["bogura", "Bogura", "বগুড়া", "rajshahi", "bogra"],
  ["joypurhat", "Joypurhat", "জয়পুরহাট", "rajshahi", "jaipurhat", "joypur hut"],
  ["naogaon", "Naogaon", "নওগাঁ", "rajshahi", "naoga"],
  ["natore", "Natore", "নাটোর", "rajshahi"],
  ["chapai-nawabganj", "Chapai Nawabganj", "চাঁপাইনবাবগঞ্জ", "rajshahi", "nawabganj", "chapainawabganj", "chapai nawabgonj", "chapai"],
  ["pabna", "Pabna", "পাবনা", "rajshahi"],
  ["rajshahi", "Rajshahi", "রাজশাহী", "rajshahi"],
  ["sirajganj", "Sirajganj", "সিরাজগঞ্জ", "rajshahi", "sirajgonj"],
  // Khulna division (10)
  ["bagerhat", "Bagerhat", "বাগেরহাট", "khulna", "bagerhut"],
  ["chuadanga", "Chuadanga", "চুয়াডাঙ্গা", "khulna"],
  ["jashore", "Jashore", "যশোর", "khulna", "jessore", "jessor"],
  ["jhenaidah", "Jhenaidah", "ঝিনাইদহ", "khulna", "jhenida", "jhenaidaha"],
  ["khulna", "Khulna", "খুলনা", "khulna"],
  ["kushtia", "Kushtia", "কুষ্টিয়া", "khulna", "kustia"],
  ["magura", "Magura", "মাগুরা", "khulna"],
  ["meherpur", "Meherpur", "মেহেরপুর", "khulna"],
  ["narail", "Narail", "নড়াইল", "khulna"],
  ["satkhira", "Satkhira", "সাতক্ষীরা", "khulna", "sathkhira"],
  // Barishal division (6)
  ["barguna", "Barguna", "বরগুনা", "barishal", "borguna"],
  ["barishal", "Barishal", "বরিশাল", "barishal", "barisal"],
  ["bhola", "Bhola", "ভোলা", "barishal"],
  ["jhalokati", "Jhalokati", "ঝালকাঠি", "barishal", "jhalakathi", "jhalokathi"],
  ["patuakhali", "Patuakhali", "পটুয়াখালী", "barishal", "potuakhali"],
  ["pirojpur", "Pirojpur", "পিরোজপুর", "barishal"],
  // Sylhet division (4)
  ["habiganj", "Habiganj", "হবিগঞ্জ", "sylhet", "hobiganj", "habigonj"],
  ["moulvibazar", "Moulvibazar", "মৌলভীবাজার", "sylhet", "moulvi bazar", "moulavibazar", "maulvibazar"],
  ["sunamganj", "Sunamganj", "সুনামগঞ্জ", "sylhet", "sunamgonj"],
  ["sylhet", "Sylhet", "সিলেট", "sylhet", "silet"],
  // Rangpur division (8)
  ["dinajpur", "Dinajpur", "দিনাজপুর", "rangpur"],
  ["gaibandha", "Gaibandha", "গাইবান্ধা", "rangpur", "gaibanda"],
  ["kurigram", "Kurigram", "কুড়িগ্রাম", "rangpur"],
  ["lalmonirhat", "Lalmonirhat", "লালমনিরহাট", "rangpur"],
  ["nilphamari", "Nilphamari", "নীলফামারী", "rangpur"],
  ["panchagarh", "Panchagarh", "পঞ্চগড়", "rangpur", "panchagar"],
  ["rangpur", "Rangpur", "রংপুর", "rangpur"],
  ["thakurgaon", "Thakurgaon", "ঠাকুরগাঁও", "rangpur", "thakurgoan"],
  // Mymensingh division (4)
  ["jamalpur", "Jamalpur", "জামালপুর", "mymensingh"],
  ["mymensingh", "Mymensingh", "ময়মনসিংহ", "mymensingh", "mymensing"],
  ["netrokona", "Netrokona", "নেত্রকোণা", "mymensingh", "netrakona", "netrokuna"],
  ["sherpur", "Sherpur", "শেরপুর", "mymensingh"],
];

export const DISTRICTS: District[] = DISTRICT_ROWS.map(
  ([slug, en, bn, divisionSlug, ...aliases]) => ({
    slug, en, name: en, bn, divisionSlug, division: divisionSlug, aliases,
  })
);

/** slug -> Bangla name, all 64 (doctor-seo DISTRICT_BN builds on this). */
export const DISTRICT_BN: Record<string, string> = Object.fromEntries(
  DISTRICTS.map((d) => [d.slug, d.bn])
);

// ---------------------------------------------------------------------
// Normalisation: English keys are lower-cased word keys ("Cox's Bazar" ->
// "cox s bazar" / also "coxs bazar" via alias); Bangla keys drop spaces,
// ZWJ/ZWNJ and punctuation so "কক্স বাজার" == "কক্সবাজার".
const normEn = (s: string | null | undefined) =>
  String(s || "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[‘’']/g, "")
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/\s+/g, " ");

const normBn = (s: string | null | undefined) =>
  String(s || "")
    .replace(/[\u200c\u200d]/g, "")
    .replace(/[^\u0980-\u09FF]+/g, "");

const hasBn = (s: string) => /[\u0980-\u09FF]/.test(s);

// Trailing generic words patients/admins append: "Dhaka District",
// "ঢাকা জেলা", "Rajshahi Division", "রাজশাহী বিভাগ".
function stripGeneric(raw: string): string {
  return raw
    .replace(/\b(district|zila|zilla|division|city|sadar)\b/gi, " ")
    .replace(/(জেলা|বিভাগ|সদর)/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const DISTRICT_BY_KEY = new Map<string, District>();
for (const d of DISTRICTS) {
  for (const v of [d.slug, d.slug.replace(/-/g, " "), d.en, ...d.aliases]) {
    const k = normEn(v);
    if (k && !DISTRICT_BY_KEY.has(k)) DISTRICT_BY_KEY.set(k, d);
  }
  const bk = normBn(d.bn);
  if (bk && !DISTRICT_BY_KEY.has(`bn:${bk}`)) DISTRICT_BY_KEY.set(`bn:${bk}`, d);
}

const DIVISION_BY_KEY = new Map<string, Division>();
for (const d of DIVISIONS) {
  for (const v of [d.slug, d.en, ...d.aliases]) {
    const k = normEn(v);
    if (k && !DIVISION_BY_KEY.has(k)) DIVISION_BY_KEY.set(k, d);
  }
  const bk = normBn(d.bn);
  if (bk && !DIVISION_BY_KEY.has(`bn:${bk}`)) DIVISION_BY_KEY.set(`bn:${bk}`, d);
}

/**
 * Canonical district slug for any raw spelling: slug, English, Bangla or
 * alias ("Bogra" / "বগুড়া" / "bogura" -> "bogura"). Exact match only —
 * free text goes through extractDistrictSlug. Null when not one of the 64.
 */
export function canonicalDistrictSlug(raw: string | null | undefined): string | null {
  const cleaned = stripGeneric(String(raw || ""));
  if (!cleaned) return null;
  if (hasBn(cleaned)) return DISTRICT_BY_KEY.get(`bn:${normBn(cleaned)}`)?.slug ?? null;
  return DISTRICT_BY_KEY.get(normEn(cleaned))?.slug ?? null;
}

/** Canonical division slug from slug / English / Bangla / alias, else null. */
export function canonicalDivisionSlug(raw: string | null | undefined): string | null {
  const cleaned = stripGeneric(String(raw || ""));
  if (!cleaned) return null;
  if (hasBn(cleaned)) return DIVISION_BY_KEY.get(`bn:${normBn(cleaned)}`)?.slug ?? null;
  return DIVISION_BY_KEY.get(normEn(cleaned))?.slug ?? null;
}

export function districtBySlug(slug: string | null | undefined): District | null {
  const canonical = canonicalDistrictSlug(slug);
  return DISTRICTS.find((d) => d.slug === canonical) ?? null;
}

export function divisionBySlug(slug: string | null | undefined): Division | null {
  const canonical = canonicalDivisionSlug(slug);
  return DIVISIONS.find((d) => d.slug === canonical) ?? null;
}

/** Division object for a district slug (aliases/Bangla accepted too). */
export function divisionOfDistrict(
  districtSlug: string | null | undefined
): Division | null {
  const district = districtBySlug(districtSlug);
  return district ? divisionBySlug(district.divisionSlug) : null;
}

/** All districts of a division (slug / English / Bangla / alias accepted). */
export function districtsOfDivision(
  divisionSlug: string | null | undefined
): District[] {
  const canonical = canonicalDivisionSlug(divisionSlug);
  return canonical ? DISTRICTS.filter((d) => d.divisionSlug === canonical) : [];
}

/** Every raw spelling that means this district (for DB variant matching). */
export function districtNameVariants(slug: string | null | undefined): string[] {
  const d = districtBySlug(slug);
  if (!d) return [];
  return Array.from(
    new Set([d.en, d.bn, d.slug.replace(/-/g, " "), ...d.aliases].filter(Boolean))
  );
}

/** Every raw spelling that means this division. */
export function divisionNameVariants(slug: string | null | undefined): string[] {
  const d = divisionBySlug(slug);
  if (!d) return [];
  return Array.from(new Set([d.en, d.bn, d.slug, ...d.aliases].filter(Boolean)));
}

/**
 * Near-patient ranking tier for a doctor district vs the patient's
 * district (`near`):
 *   0 = divisional city of the patient's division (specialist hub first,
 *       e.g. near=pabna -> Rajshahi doctors before Pabna's own)
 *   1 = patient's own district
 *   2 = another district in the same division
 *   3 = rest of Bangladesh
 *   4 = unknown (doctor or near district not one of the 64)
 * When `near` IS the divisional city, its doctors are tier 0.
 */
export function locationTier(
  doctorDistrictSlug: string | null | undefined,
  nearDistrictSlug: string | null | undefined
): 0 | 1 | 2 | 3 | 4 {
  const doctor = districtBySlug(doctorDistrictSlug);
  const near = districtBySlug(nearDistrictSlug);
  if (!doctor || !near) return 4;
  const division = divisionBySlug(near.divisionSlug);
  if (division && doctor.slug === division.divisionalCitySlug) return 0;
  if (doctor.slug === near.slug) return 1;
  if (doctor.divisionSlug === near.divisionSlug) return 2;
  return 3;
}

// ---------------------------------------------------------------------
// Free-text extraction (chamberAddress / search q): longest variant wins,
// English on word boundaries, Bangla as substring.
const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const EXTRACT_VARIANTS: { slug: string; variant: string; bn: boolean }[] =
  DISTRICTS.flatMap((d) =>
    districtNameVariants(d.slug)
      // Skip ultra-short/ambiguous aliases in free text ("ctg", "chapai"
      // is kept: it only means Chapai Nawabganj in an address).
      .filter((v) => normEn(v).length >= 4 || hasBn(v))
      .map((variant) => ({ slug: d.slug, variant, bn: hasBn(variant) }))
  ).sort((a, b) => b.variant.length - a.variant.length);

/** First (longest-match) known district named inside free text, else null. */
export function extractDistrictSlug(text: string | null | undefined): string | null {
  const raw = String(text || "");
  if (!raw.trim()) return null;
  const exact = canonicalDistrictSlug(raw);
  if (exact) return exact;
  const lower = ` ${normEn(raw)} `;
  const bnText = normBn(raw);
  // Longest variant wins; ties go to the LAST mention — addresses end
  // with the city ("Laxmipur, Rajshahi" is Rajshahi, not Lakshmipur
  // district; "Bogura Road, Rajshahi" likewise).
  let best: { slug: string; len: number; at: number } | null = null;
  for (const { slug, variant, bn } of EXTRACT_VARIANTS) {
    const needle = bn ? normBn(variant) : normEn(variant);
    if (!needle) continue;
    let at = -1;
    if (bn) at = bnText.lastIndexOf(needle);
    else {
      const m = new RegExp(`(^|[^a-z0-9])(${escapeRe(needle)})(?=[^a-z0-9]|$)`, "g");
      let hit: RegExpExecArray | null;
      while ((hit = m.exec(lower))) at = hit.index;
    }
    if (at >= 0 && (!best || needle.length > best.len || (needle.length === best.len && at > best.at))) {
      best = { slug, len: needle.length, at };
    }
  }
  return best?.slug ?? null;
}

/**
 * A doctor's canonical district slug: profile district first (when it is
 * one of the 64), else primary active chamber city/district/area, else
 * any active chamber, else a district named in chamberAddress / chamber
 * address. Null when nothing names a real district — never invented.
 */
// Well-known institutions whose name alone fixes the district even when
// no city is stored ("RMCH", "Dhaka Medical College", "DMC"). Word-
// boundary matched on normalised text; longest pattern first.
const INSTITUTION_DISTRICT: [RegExp, string][] = [
  [/\brajshahi medical\b/, "rajshahi"], [/\brmch\b/, "rajshahi"],
  [/\bdhaka medical\b/, "dhaka"], [/\bdmc\b/, "dhaka"],
  [/\bchattogram medical\b|\bchittagong medical\b|\bcmch\b/, "chattogram"],
  [/\bkhulna medical\b/, "khulna"], [/\bsylhet mag\b|\bsomch\b/, "sylhet"],
  [/\brangpur medical\b/, "rangpur"], [/\bmymensingh medical\b/, "mymensingh"],
  [/\bbarishal medical\b|\bbarisal medical\b/, "barishal"],
  [/\bcumilla medical\b|\bcomilla medical\b/, "cumilla"],
  [/\bbogura medical\b|\bbogra medical\b|\bszmc\b/, "bogura"],
  [/\bdinajpur medical\b/, "dinajpur"], [/\bpabna medical\b/, "pabna"],
  [/\bnoakhali medical\b/, "noakhali"], [/\bjashore medical\b|\bjessore medical\b/, "jashore"],
  [/\bfaridpur medical\b/, "faridpur"], [/\btangail medical\b/, "tangail"],
  [/\bcox'?s bazar medical\b/, "coxs-bazar"],
];
/** District named by a hospital/institution string, else null. City in
 *  the text wins ("Popular Diagnostic Center, Rajshahi" -> rajshahi);
 *  known-institution patterns cover city-less names ("RMCH", "DMC"). */
export function institutionDistrictSlug(text: string | null | undefined): string | null {
  const fromText = extractDistrictSlug(text);
  if (fromText) return fromText;
  const key = ` ${normEn(text)} `;
  for (const [re, slug] of INSTITUTION_DISTRICT) if (re.test(key)) return slug;
  return null;
}

export function doctorDistrictSlug(d: any): string | null {
  // ONE canonical derivation for directory tiering, city/district
  // filter, district landing page and every count (v4 root fix: these
  // used divergent paths — SQL substring vs profile-first — giving
  // Rajshahi section 137/139 vs city filter 141, union 143).
  // Decision rule: where the patient actually visits wins. Primary
  // chamber, then hospital affiliation / chamber address naming a
  // district (incl. divisional city: RMCH, "Popular Diagnostic
  // Center, Rajshahi"), then other chambers, THEN profile district,
  // then current-experience hospital. A stale/wrong profile district
  // therefore cannot pull a Rajshahi-chamber doctor nationwide.
  const chambers: any[] = (Array.isArray(d?.chambers) ? d.chambers : [])
    .filter((c: any) => c?.isActive !== false);
  const primary = chambers.filter((c: any) => c?.isPrimary);
  const rest = chambers.filter((c: any) => !c?.isPrimary);
  for (const c of primary) {
    const slug =
      canonicalDistrictSlug(c?.city) ||
      canonicalDistrictSlug(c?.district) ||
      extractDistrictSlug(c?.address) ||
      institutionDistrictSlug(c?.name) ||
      canonicalDistrictSlug(c?.area);
    if (slug) return slug;
  }
  const fromHospital = institutionDistrictSlug(d?.hospitalAffiliation);
  if (fromHospital) return fromHospital;
  const fromAddress = extractDistrictSlug(d?.chamberAddress);
  if (fromAddress) return fromAddress;
  for (const c of rest) {
    const slug =
      canonicalDistrictSlug(c?.city) ||
      canonicalDistrictSlug(c?.district) ||
      extractDistrictSlug(c?.address) ||
      institutionDistrictSlug(c?.name) ||
      canonicalDistrictSlug(c?.area);
    if (slug) return slug;
  }
  const own = canonicalDistrictSlug(d?.district);
  if (own) return own;
  const exps: any[] = Array.isArray(d?.experiences) ? d.experiences : [];
  const expOrdered = [...exps.filter((e: any) => e?.isCurrent), ...exps.filter((e: any) => !e?.isCurrent)];
  for (const e of expOrdered) {
    const slug = institutionDistrictSlug(e?.hospitalName || e?.institution || e?.hospital);
    if (slug) return slug;
  }
  return null;
}

// ---------------------------------------------------------------------
// Auto-detect: district HQ centre coordinates (approx.) for nearest-
// district matching from browser geolocation. Coordinates are used
// only in the patient's browser to pick a district slug; precise
// coordinates are never stored or sent to the server.
export const DISTRICT_CENTRES: Record<string, [number, number]> = {
  dhaka: [23.8103, 90.4125], faridpur: [23.607, 89.842], gazipur: [23.999, 90.42],
  gopalganj: [23.005, 89.826], kishoreganj: [24.444, 90.776], madaripur: [23.164, 90.189],
  manikganj: [23.864, 90.004], munshiganj: [23.542, 90.53], narayanganj: [23.623, 90.5],
  narsingdi: [23.922, 90.715], rajbari: [23.757, 89.644], shariatpur: [23.242, 90.434],
  tangail: [24.251, 89.916],
  bandarban: [22.195, 92.218], brahmanbaria: [23.957, 91.111], chandpur: [23.233, 90.671],
  chattogram: [22.357, 91.783], "coxs-bazar": [21.427, 92.005], cumilla: [23.461, 91.185],
  feni: [23.023, 91.397], khagrachhari: [23.119, 91.985], lakshmipur: [22.944, 90.828],
  noakhali: [22.87, 91.099], rangamati: [22.732, 92.298],
  bogura: [24.846, 89.377], joypurhat: [25.102, 89.024], naogaon: [24.794, 88.931],
  natore: [24.42, 89.0], "chapai-nawabganj": [24.596, 88.277], pabna: [24.006, 89.237],
  rajshahi: [24.374, 88.604], sirajganj: [24.453, 89.7],
  bagerhat: [22.651, 89.785], chuadanga: [23.64, 88.841], jashore: [23.169, 89.213],
  jhenaidah: [23.545, 89.153], khulna: [22.845, 89.54], kushtia: [23.901, 89.12],
  magura: [23.487, 89.419], meherpur: [23.762, 88.632], narail: [23.172, 89.512],
  satkhira: [22.718, 89.07],
  barguna: [22.095, 90.112], barishal: [22.701, 90.354], bhola: [22.686, 90.648],
  jhalokati: [22.64, 90.198], patuakhali: [22.359, 90.329], pirojpur: [22.579, 89.975],
  habiganj: [24.374, 91.415], moulvibazar: [24.482, 91.777], sunamganj: [25.065, 91.407],
  sylhet: [24.905, 91.869],
  dinajpur: [25.621, 88.635], gaibandha: [25.329, 89.528], kurigram: [25.807, 89.629],
  lalmonirhat: [25.917, 89.284], nilphamari: [25.931, 88.856], panchagarh: [26.341, 88.555],
  rangpur: [25.743, 89.275], thakurgaon: [26.034, 88.461],
  jamalpur: [24.937, 89.937], mymensingh: [24.747, 90.42], netrokona: [24.883, 90.727],
  sherpur: [25.02, 90.015],
};

export interface NearestDistrict { district: District; division: Division | null; distanceKm: number }

/** Nearest district centre to a lat/lng (haversine). Edge-of-district
 *  patients may match a neighbouring district; UI always lets the
 *  patient change it, and manual choice overrides auto-detect. */
export function nearestDistrict(lat: number, lng: number): NearestDistrict | null {
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  const rad = (d: number) => (d * Math.PI) / 180;
  let best: NearestDistrict | null = null;
  for (const d of DISTRICTS) {
    const c = DISTRICT_CENTRES[d.slug];
    if (!c) continue;
    const dLat = rad(c[0] - lat), dLng = rad(c[1] - lng);
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(rad(lat)) * Math.cos(rad(c[0])) * Math.sin(dLng / 2) ** 2;
    const km = 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    if (!best || km < best.distanceKm) best = { district: d, division: divisionBySlug(d.divisionSlug), distanceKm: km };
  }
  return best;
}
