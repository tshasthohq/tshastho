const fs = require("fs");
const dir = "src/components/home/";
const files = {};
const read = (f) => (files[f] ??= fs.readFileSync(dir + f, "utf8"));
function rep(file, find, to) {
  const s = read(file);
  const found = typeof find === "string" ? s.includes(find) : find.test(s);
  if (!found) throw new Error(`Paini: ${file} -> ${find}\nKono file bodlano hoyni.`);
  files[file] = s.replace(find, () => to);
}
if (read("HomeHero.tsx").includes("Caveat")) { console.log("Age-i jog kora hoyeche"); process.exit(0); }

// ---------- Hero ----------
const H = "HomeHero.tsx";
rep(H, '{t("hero.badge")}', '{t("w.hero.badge2", "Bangladesh\'s Integrated HealthTech Platform")}');
rep(H, /\{t\("hero\.h1a"\)\}[^\n]*\{t\("hero\.h1c"\)\}<\/span>/,
  '{t("w.Your Complete", "Your Complete")} <span className="md:block">{t("w.Healthcare", "Healthcare")}</span> <span className="block text-emerald-600">{t("w.Platform", "Platform")}</span>');
rep(H, '{t("hero.sub")}', '{t("w.hero.sub2", "Doctors, Hospitals, Pharmacy, Blood Bank, Telemedicine and more — all in one place.")}');
rep(H, "px-7 py-3.5 rounded-full bg-white text-blue-950", "inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-white text-blue-950");
rep(H, '>{t("w.Explore Services", "Explore Services")}</a>', '><CirclePlay size={24} className="fill-blue-600 text-white" />{t("w.Explore Services", "Explore Services")}</a>');
rep(H, /<p className="hidden \w+:block absolute top-8[^\n]*<\/p>/,
  `<div className="hidden md:block absolute top-6 right-4 max-w-44 -rotate-6 text-center text-blue-800">
            <p className={\`\${script.className} text-3xl leading-none\`}>{t("foot.slogan")}</p>
            <svg aria-hidden="true" viewBox="0 0 160 16" className="w-full h-4"><path d="M6 12C50 4 110 2 154 6" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" /></svg>
          </div>`);
rep(H, /<svg aria-hidden="true" className="absolute bottom-0[\s\S]*?<\/svg>/,
  `<svg aria-hidden="true" className="absolute bottom-0 left-0 w-full h-40 md:h-52" viewBox="0 0 1440 120" preserveAspectRatio="none">
          <path d="M0 5C110 85 420 125 720 108C1040 90 1300 75 1440 15V120H0Z" className="fill-emerald-400/50" />
          <path d="M0 55C220 125 560 98 820 116C1100 130 1320 100 1440 55V120H0Z" className="fill-blue-500/40" />
        </svg>`);
rep(H, '"use client";', '"use client";\n\nimport { CirclePlay } from "lucide-react";\nimport { Caveat } from "next/font/google";');
rep(H, "type Props", 'const script = Caveat({ subsets: ["latin"], weight: "700" });\n\ntype Props');

// ---------- How It Works ----------
const W = "HomeHowGlobal.tsx";
rep(W, '<h2 className="text-2xl font-black text-blue-950">{t("how.title")}</h2>',
  '<span className="inline-block mb-2 px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold">{t("w.Simple Steps", "Simple Steps")}</span>\n          <h2 className="text-2xl font-black text-blue-950">{t("how.title")}</h2>');
rep(W, "<div key={n}>", '<div key={n} className="relative">\n                {n < 3 && <ArrowRight aria-hidden="true" size={18} className="absolute -right-3 top-5 text-blue-900" />}');
rep(W, /<span className=\{`mx-auto w-14[^\n]*<\/span>/,
  '<span className={`relative mx-auto w-14 h-14 rounded-2xl ${color} text-white flex items-center justify-center shadow-lg`}><Icon size={26} /><span className="absolute -top-2 -left-2 w-6 h-6 rounded-full bg-white text-blue-700 text-xs font-black flex items-center justify-center shadow">{n}</span></span>');
rep(W, '{t("how.s" + n)}', '{String(t("how.s" + n)).replace(/^[0-9০-৯]+[.।)]\\s*/, "")}');

// ---------- About ----------
const A = "HomeAbout.tsx";
rep(A, /<div aria-hidden="true" className="min-h-64[\s\S]*?\/>/,
  `<div aria-hidden="true" className="relative mx-3">
          <div className="absolute -inset-3 rotate-6 rounded-[55%_45%_50%_50%/45%_55%_45%_55%] bg-gradient-to-br from-blue-500/40 to-emerald-400/50" />
          <div className="relative min-h-64 md:min-h-80 rounded-[45%_55%_50%_50%/55%_45%_55%_45%] bg-cover bg-center shadow-xl shadow-blue-500/20"
            style={{ backgroundImage: "url('/images/about-family.webp'), linear-gradient(135deg, #3b82f6, #34d399)" }} />
          <div className="absolute -left-4 bottom-0 w-20 h-40 rounded-2xl border-4 border-slate-900 bg-white shadow-2xl flex flex-col items-center justify-center gap-2 px-1">
            <img src="/logo.png" alt="" className="w-full object-contain" />
            <span className="w-12 h-2 rounded-full bg-blue-600" />
            <span className="w-12 h-2 rounded-full bg-emerald-400" />
          </div>
          <span className="absolute -right-3 top-8 w-14 h-14 rounded-full bg-gradient-to-br from-teal-400 to-emerald-600 text-white flex items-center justify-center shadow-xl"><HeartPulse size={28} /></span>
          <span className="absolute -right-1 bottom-8 w-14 h-14 rounded-2xl bg-gradient-to-br from-blue-500 to-blue-800 text-white flex items-center justify-center shadow-xl"><ShieldPlus size={30} /></span>
        </div>`);
rep(A, '"use client";', '"use client";\n\nimport { HeartPulse, ShieldPlus } from "lucide-react";');

// ---------- Footer ----------
const F = "HomeFooter.tsx";
rep(F, /<p className="flex items-center gap-2"><MapPin[^\n]*<\/p>/,
  read(F).match(/<p className="flex items-center gap-2"><MapPin[^\n]*<\/p>/)[0] +
  '\n            <a href="mailto:hamzahtamim0@gmail.com" className="flex items-center gap-2 break-all"><Mail size={16} className="shrink-0" />hamzahtamim0@gmail.com</a>');
rep(F, "<HeartPulse size={34}", "<HeartPulse size={52}");
rep(F, '<p>{t("foot.slogan")}</p>', '<p className="flex items-center justify-center gap-1">{t("w.Designed with", "Designed with")} <Heart size={14} className="fill-red-500 text-red-500" /> {t("w.for a Healthier Bangladesh", "for a Healthier Bangladesh")}</p>');
rep(F, '"use client";', '"use client";\n\nimport { Heart, Mail } from "lucide-react";');

// shob match korle tobei likhbe
fs.mkdirSync("/tmp/home-before-extras", { recursive: true });
for (const [f, s] of Object.entries(files)) {
  fs.copyFileSync(dir + f, "/tmp/home-before-extras/" + f);
  fs.writeFileSync(dir + f, s);
  console.log("Done:", f);
}
