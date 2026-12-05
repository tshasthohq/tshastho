const fs = require("fs");
const d = "src/components/home/";
function edit(file, test, fn) {
  const s = fs.readFileSync(d + file, "utf8");
  if (!test.test(s)) return console.log("Skip:", file);
  fs.writeFileSync(d + file, fn(s));
  console.log("Done:", file);
}
const icon = /<span className=\{`w-12 h-12 rounded-full[^\n]*\n\s*<Icon size=\{26\} \/>/;
edit("HomeServices.tsx", icon, (s) => s
  .replace(icon, '<span className={`w-14 h-14 rounded-2xl flex items-center justify-center text-white bg-gradient-to-br shadow-lg ${colors[href] || "from-blue-400 to-blue-700"}`}>\n                <Icon size={28} strokeWidth={2.2} />')
  .replace("const card", `const colors: Record<string, string> = {
  "/doctors": "from-sky-400 to-blue-600", "/hospitals": "from-teal-400 to-emerald-600",
  "/diagnostics": "from-violet-400 to-indigo-600", "/medicines": "from-emerald-400 to-green-600",
  "/ambulance": "from-red-400 to-red-600", "/blood-bank": "from-rose-400 to-red-700",
  "/home-care": "from-cyan-400 to-blue-600", "/telemedicine": "from-blue-400 to-indigo-600",
  "/vaccination": "from-sky-400 to-cyan-600",
};
const card`));
const globe = /<Globe aria-hidden[^\n]*\/>/;
edit("HomeHowGlobal.tsx", globe, (s) => s.replace(globe,
  `<div aria-hidden="true" className="absolute inset-0 bg-cover bg-right" style={{ backgroundImage: "url('/images/global.webp')" }} />
          <div aria-hidden="true" className="absolute inset-y-0 left-0 w-3/4 bg-gradient-to-r from-blue-950 via-blue-950/70 to-transparent" />`));
edit("HomeHero.tsx", /hidden lg:block absolute top-8/, (s) => s.replace("hidden lg:block absolute top-8", "hidden md:block absolute top-8"));
