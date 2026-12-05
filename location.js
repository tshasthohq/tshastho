const fs = require("fs");
const hf = "src/components/home/HomeHero.tsx";
const df = "src/app/doctors/page.tsx";
let h = fs.readFileSync(hf, "utf8");
let d = fs.readFileSync(df, "utf8");
if (h.includes("CITIES") || d.includes("CITIES")) { console.log("Age-i jog kora hoyeche"); process.exit(0); }
function rep(s, find, to) {
  if (!s.includes(find)) { console.log("Paini:", find, "\nKono file bodlano hoyni"); process.exit(1); }
  return s.replace(find, () => to);
}
const cities = 'const CITIES = ["Dhaka", "Chattogram", "Rajshahi", "Khulna", "Barishal", "Sylhet", "Rangpur", "Mymensingh"];';
const options = `<option value="">{t("w.All Bangladesh", "All Bangladesh")}</option>
              {CITIES.map((c) => <option key={c} value={c}>{t("w." + c, c)}</option>)}`;

// ---------- Home hero ----------
h = rep(h, "type Props", cities + "\n\ntype Props");
h = rep(h, "const { t } = useLanguage();", `const { t } = useLanguage();
  const router = useRouter();
  const [city, setCity] = useState("");
  const submit = () => {
    if (!city) return go();
    const params = new URLSearchParams({ city });
    if (query.trim()) params.set("q", query.trim());
    router.push("/doctors?" + params.toString());
  };`);
h = rep(h, "e.preventDefault(); go();", "e.preventDefault(); submit();");
h = rep(h, '<button type="submit"', `<label className="flex items-center gap-2 px-4 rounded-xl border border-slate-100">
            <MapPin size={20} className="text-blue-600 shrink-0" />
            <select aria-label="Location" value={city} onChange={(e) => setCity(e.target.value)} className="w-full md:w-40 py-3 bg-transparent text-blue-950 focus:outline-none">
              ${options}
            </select>
          </label>
          <button type="submit"`);
h = rep(h, '"use client";', '"use client";\n\nimport { useState } from "react";\nimport { useRouter } from "next/navigation";\nimport { MapPin } from "lucide-react";');

// ---------- Doctors page ----------
d = rep(d, "export default function DoctorsPage", cities + "\n\nexport default function DoctorsPage");
d = rep(d, 'const [search, setSearch] = useState("");', 'const [search, setSearch] = useState("");\n  const [city, setCity] = useState("");');
d = rep(d, "if (q) setSearch(q);", 'if (q) setSearch(q);\n    setCity(new URLSearchParams(window.location.search).get("city") || "");');
d = rep(d, "&page=${page}&limit=24", "&city=${encodeURIComponent(city)}&page=${page}&limit=24");
d = rep(d, "[mode, dSearch, page]", "[mode, dSearch, page, city]");
d = rep(d, '<div className="flex gap-2 overflow-x-auto">', `<select aria-label="Location" value={city} onChange={(e) => { setCity(e.target.value); setPage(1); }}
          className="w-full md:w-60 px-4 py-3 rounded-2xl bg-white border border-slate-200 text-slate-700">
              ${options}
        </select>

        <div className="flex gap-2 overflow-x-auto">`);

fs.writeFileSync(hf, h);
fs.writeFileSync(df, d);
console.log("Done");
