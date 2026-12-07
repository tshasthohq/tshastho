// Raw text from any lab machine -> normalized results. Supports ASTM (E1381/E1394), HL7 v2, simple CSV.
export type AzResult = { code: string; value: string; unit?: string; flag?: string };
export type AzGroup = { sampleId: string | null; results: AzResult[] };

const t = (s?: string) => (s ?? "").trim();
const comp = (s: string | undefined, sep = "^") => (s ?? "").split(sep).map((x) => x.trim());

function parseAstm(raw: string): AzGroup[] {
  const text = raw.replace(/[\x03\x17][0-9A-Fa-f]{2}/g, "").replace(/[\x02\x03\x04\x05\x06\x15\x17]/g, "");
  const lines = text.split(/\r\n|\r|\n|\x0b/).map((l) => l.replace(/^\d(?=[HPORCLMQS]\|)/, "")).filter(Boolean);
  const groups: AzGroup[] = [];
  let cur: AzGroup | null = null;
  for (const line of lines) {
    const type = line[0];
    const f = line.split("|");
    if (type === "O") {
      const sid = t(comp(f[3])[0]) || t(comp(f[2])[0]);
      cur = { sampleId: sid || null, results: [] };
      groups.push(cur);
    } else if (type === "R") {
      if (!cur) { cur = { sampleId: null, results: [] }; groups.push(cur); }
      const parts = comp(f[2]);
      const code = parts.slice(3).find(Boolean) || parts.find(Boolean) || "";
      const value = t(comp(f[3])[0]);
      if (!code || value === "") continue;
      cur.results.push({ code, value, unit: t(f[4]) || undefined, flag: t(f[6]) || undefined });
    }
  }
  return groups.filter((g) => g.results.length);
}

function parseHl7(raw: string): AzGroup[] {
  const text = raw.replace(/[\x0b\x1c]/g, "");
  const segs = text.split(/\r\n|\r|\n/).map((s) => s.trim()).filter(Boolean);
  const groups: AzGroup[] = [];
  let cur: AzGroup | null = null;
  let orc = "";
  for (const s of segs) {
    const f = s.split("|");
    if (f[0] === "ORC") orc = t(comp(f[3])[0]) || t(comp(f[2])[0]);
    if (f[0] === "OBR") {
      const sid = t(comp(f[3])[0]) || t(comp(f[2])[0]) || orc;
      cur = { sampleId: sid || null, results: [] };
      groups.push(cur);
    } else if (f[0] === "OBX") {
      const type = t(f[2]);
      if (["ED", "RP", "FT"].includes(type)) continue;
      if (!cur) { cur = { sampleId: orc || null, results: [] }; groups.push(cur); }
      const id = comp(f[3]);
      const code = id[0] || id[1] || "";
      const value = t(comp(f[5])[0]);
      if (!code || value === "") continue;
      cur.results.push({ code, value, unit: t(comp(f[6])[0]) || undefined, flag: t(f[8]) || undefined });
    }
  }
  return groups.filter((g) => g.results.length);
}

function parseCsv(raw: string): AzGroup[] {
  const map = new Map<string, AzGroup>();
  for (const line of raw.split(/\r\n|\r|\n/)) {
    const c = line.split(",").map((x) => x.trim().replace(/^"|"$/g, ""));
    if (c.length < 3 || ["sampleid", "sample", "id", "sample_id"].includes(c[0].toLowerCase())) continue;
    const g = map.get(c[0]) || { sampleId: c[0] || null, results: [] };
    if (c[1] && c[2] !== "") g.results.push({ code: c[1], value: c[2], unit: c[3] || undefined, flag: c[4] || undefined });
    map.set(c[0], g);
  }
  return [...map.values()].filter((g) => g.results.length);
}

export function parseAnalyzer(protocol: string, raw: string): AzGroup[] {
  if (protocol === "HL7") return parseHl7(raw);
  if (protocol === "CSV") return parseCsv(raw);
  return parseAstm(raw);
}
