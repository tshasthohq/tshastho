// One format everywhere: "Asst. Prof. Dr. Farid Ahmmed Khan, MBBS, BCS, FCPS, MD"
// Designation na thakle sudhu "Dr. Name". Full "Assistant Professor" ele short
// "Asst. Prof." hoye jabe (doctor-name helper diye).
import { shortDesignation, stripNamePrefix } from "@/lib/doctor-name";

type R = { name?: string | null; designation?: string | null; degree?: string | null; type?: string | null };
export function doctorLabel(r: R | null | undefined, opts: { degree?: boolean } = {}): string {
  if (!r) return "";
  const withDegree = opts.degree !== false;
  const rawName = (r.name || "").trim();
  const isDoc = !r.type || r.type === "DOCTOR";
  // Designation field, na hole name-er age lekha thakle sekhan theke.
  const des = isDoc ? shortDesignation(r.designation) || shortDesignation(rawName) : "";
  const clean = isDoc ? stripNamePrefix(rawName) : rawName;
  const name = isDoc && clean ? `Dr. ${clean}` : clean;
  const base = [des, name].filter(Boolean).join(" ");
  const deg = (r.degree || "").trim();
  return withDegree && deg ? base + ", " + deg : base;
}
