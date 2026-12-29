// Doctor designation prefix: Prof. / Assoc. Prof. / Asst. Prof. Dr. Name, MBBS...
// Designation na thakle sudhu "Dr. Name". Source priority:
// 1) doctor.designation field, 2) current experience designation,
// 3) name-er age lekha designation (imported data), 4) degrees text-e thakle.
const MAP: Array<[RegExp, string, string]> = [
  // [pattern, EN short, BN short]
  [/\b(associate|assoc\.?)\s*(professor|prof\.?)\b|সহযোগী\s*অধ্যাপক/i, "Assoc. Prof.", "সহযোগী অধ্যাপক"],
  [/\b(assistant|asst\.?|astt\.?)\s*(professor|prof\.?)\b|সহকারী\s*অধ্যাপক/i, "Asst. Prof.", "সহকারী অধ্যাপক"],
  [/\b(professor|prof\.?)\b|অধ্যাপক/i, "Prof.", "অধ্যাপক"],
];

export function shortDesignation(raw: any, bn = false): string {
  const s = String(raw || "").trim();
  if (!s) return "";
  for (const [re, en, bnText] of MAP) if (re.test(s)) return bn ? bnText : en;
  return "";
}

export function stripNamePrefix(raw: any): string {
  return String(raw || "")
    .replace(/^(associate\s+professor|assistant\s+professor|assoc\.?\s*prof\.?|asst\.?\s*prof\.?|astt\.?\s*prof\.?|professor|prof\.?|সহযোগী\s*অধ্যাপক|সহকারী\s*অধ্যাপক|অধ্যাপক)\s+/i, "")
    .replace(/^(dr\.?|ডা\.?|ডাক্তার)\s+/i, "")
    .replace(/^(associate\s+professor|assistant\s+professor|assoc\.?\s*prof\.?|asst\.?\s*prof\.?|professor|prof\.?)\s+/i, "")
    .replace(/^(dr\.?|ডা\.?|ডাক্তার)\s+/i, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function doctorDesignation(d: any, bn = false): string {
  const exps = Array.isArray(d?.experiences) ? d.experiences : [];
  // Current experience first, then most recent — designation jekhanei thakuk
  // (Farid Ahmmed Khan: Experience-e "Assistant Professor", Present).
  const ordered = [...exps].sort((a: any, b: any) =>
    Number(!!b?.isCurrent) - Number(!!a?.isCurrent) ||
    Number(b?.startYear || 0) - Number(a?.startYear || 0));
  const expDesignation = ordered.map((e: any) => shortDesignation(e?.designation, bn)).find(Boolean) || "";
  return (
    shortDesignation(d?.designation, bn) ||
    expDesignation ||
    shortDesignation(d?.fullName || d?.user?.name || d?.displayName, bn) ||
    shortDesignation(d?.degrees, bn)
  );
}

// "Prof. Dr. Korim Khan" / BN: "অধ্যাপক ডা. Korim Khan" / designation na thakle "Dr. Korim Khan"
export function doctorTitleName(d: any, bn = false): string {
  const name = stripNamePrefix(d?.user?.name || d?.fullName || d?.displayName) || "Doctor";
  const desig = doctorDesignation(d, bn);
  return `${desig ? desig + " " : ""}${bn ? "ডা." : "Dr."} ${name}`;
}

// Degrees line: "MBBS, BCS, FCPS, MD" — designation word bad diye clean.
export function doctorDegreesLine(d: any): string {
  let s = String(d?.degrees || "").trim();
  if (!s && Array.isArray(d?.qualifications) && d.qualifications.length) {
    s = d.qualifications.map((q: any) => q?.degree).filter(Boolean).join(", ");
  }
  return s
    .replace(/\b(associate|assistant|assoc\.?|asst\.?|astt\.?)?\s*(professor|prof\.?)\b/gi, "")
    .replace(/সহযোগী\s*অধ্যাপক|সহকারী\s*অধ্যাপক|অধ্যাপক/g, "")
    .replace(/\s*,\s*,+/g, ", ")
    .replace(/^[\s,;|/-]+|[\s,;|/-]+$/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

// Full one-line: "Prof. Dr. Korim Khan, MBBS, BCS, FCPS, MD"
export function doctorFullTitle(d: any, bn = false): string {
  const deg = doctorDegreesLine(d);
  return doctorTitleName(d, bn) + (deg ? `, ${deg}` : "");
}
