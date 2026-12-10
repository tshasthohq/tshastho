// One format everywhere: "Asst. Prof. Dr. Farid, MBBS"
type R = { name?: string | null; designation?: string | null; degree?: string | null; type?: string | null };
export function doctorLabel(r: R | null | undefined, opts: { degree?: boolean } = {}): string {
  if (!r) return "";
  const withDegree = opts.degree !== false;
  let name = (r.name || "").trim();
  const des = (r.designation || "").trim();
  const isDoc = !r.type || r.type === "DOCTOR";
  if (isDoc && name && !/^(dr|prof|assoc|asst|md)\b\.?/i.test(name)) name = "Dr. " + name;
  const base = [des, name].filter(Boolean).join(" ");
  const deg = (r.degree || "").trim();
  return withDegree && deg ? base + ", " + deg : base;
}
