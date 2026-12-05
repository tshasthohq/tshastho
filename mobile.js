const fs = require("fs");
const d = "src/components/home/";
const css = "src/app/globals.css";
const MARK = "/* mobile-polish */";
const files = {};
const missing = [];
const load = (p) => (files[p] ??= { old: fs.readFileSync(p, "utf8") });

// find thakle bodlay; age-i kora thakle skip; kichui na paile missing
function edit(file, find, to, done) {
  const f = load(d + file);
  f.s ??= f.old;
  if (f.s.includes(done)) return;
  if (!find.test(f.s)) return missing.push(`${file} -> ${done}`);
  f.s = f.s.replace(find, to);
}

if (!fs.existsSync(css)) { console.log("Paini: " + css + "\nProject folder theke chalan. Kono file bodlano hoyni."); process.exit(1); }

// 1. Dan pashe sada daag (chobi screen er baire jacchilo)
edit("HomeAbout.tsx", /bg-no-repeat scale-110/, "bg-no-repeat md:scale-110", "bg-no-repeat md:scale-110");
// 2. Icon er pichone dhusor chowko
edit("HomeAbout.tsx", /w-11 h-11 shrink-0 object-contain/, "w-11 h-11 shrink-0 object-contain mix-blend-multiply brightness-[1.06]", "brightness-[1.06]");
edit("HomeServices.tsx", /object-contain mix-blend-multiply(?! brightness)/g, "object-contain mix-blend-multiply brightness-[1.06]", "brightness-[1.06]");
// 3. Hero er dheu mobile e chhoto
edit("HomeHero.tsx", /w-full h-40 md:h-52/, "w-full h-14 md:h-52", "w-full h-14 md:h-52");

// 4. How It Works: mobile e upor-niche
const W = "HomeHowGlobal.tsx";
edit(W, /grid grid-cols-3 gap-3/, "grid md:grid-cols-3 gap-5 md:gap-3", "grid md:grid-cols-3");
edit(W, /<div key=\{n\} className="relative">/, '<div key={n} className="relative flex items-start gap-4 text-left md:block md:text-center">', "md:block md:text-center");
edit(W, /className="absolute -right-3 top-5 text-blue-900"/, 'className="hidden md:block absolute -right-3 top-5 text-blue-900"', "hidden md:block absolute -right-3");
edit(W, /className=\{`relative mx-auto w-14/, "className={`relative shrink-0 md:mx-auto w-14", "relative shrink-0 md:mx-auto");
edit(W, /<h3 className="mt-3 (text-sm font-black text-blue-950">[\s\S]*?\{t\("how\.d" \+ n\)\}<\/p>)/,
  (_, rest) => `<div>\n                <h3 className="md:mt-3 ${rest}\n                </div>`, '<h3 className="md:mt-3');
// 5. Global card
edit(W, /max-w-\[62%\]/, "max-w-[88%] md:max-w-[62%]", "max-w-[88%] md:max-w-[62%]");
edit(W, /(href="\/international"[^>]*?className=")(?!whitespace-nowrap)/, "$1whitespace-nowrap ", "whitespace-nowrap");

// 6. Footer: email ek line e
const F = "HomeFooter.tsx";
edit(F, /grid grid-cols-2 md:grid-cols-5 gap-6/, "grid grid-cols-2 md:grid-cols-[1.1fr_0.8fr_0.9fr_0.9fr_1.3fr] gap-6", "md:grid-cols-[1.1fr");
edit(F, /<div className="text-sm space-y-3">/, '<div className="col-span-2 md:col-span-1 text-sm space-y-3">', "col-span-2 md:col-span-1 text-sm");
edit(F, /gap-1\.5 text-xs break-all/, "gap-1.5 break-all md:text-xs", "break-all md:text-xs");

// 7. Specialty line er niche scrollbar lukano (shudhu mobile)
const g = load(css);
g.s = g.old.includes(MARK) ? g.old : g.old.trimEnd() + `\n\n${MARK}
@media (max-width: 767px) {
  .md\\:hidden .overflow-x-auto { scrollbar-width: none; }
  .md\\:hidden .overflow-x-auto::-webkit-scrollbar { display: none; }
}\n`;

if (missing.length) {
  console.log("Paini:\n  " + missing.join("\n  ") + "\nKono file bodlano hoyni. Ei lekha tar screenshot din.");
  process.exit(1);
}
const changed = Object.entries(files).filter(([, f]) => f.s !== undefined && f.s !== f.old);
if (!changed.length) { console.log("Age-i kora hoyeche"); process.exit(0); }
const backup = "/tmp/before-mobile-" + Date.now();
fs.mkdirSync(backup, { recursive: true });
for (const [p, f] of changed) {
  fs.copyFileSync(p, backup + "/" + p.split("/").pop());
  fs.writeFileSync(p, f.s);
  console.log("Done:", p);
}
console.log("Backup:", backup);
