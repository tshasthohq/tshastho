#!/usr/bin/env bash
set -e
[ -f src/app/page.tsx ] || { echo "Project folder theke chalan"; exit 1; }
cp src/app/page.tsx "/workspaces/page.tsx.$(date +%H%M%S).bak" 2>/dev/null || cp src/app/page.tsx "/tmp/page.tsx.bak"
mkdir -p src/components/home

cat > src/components/home/HomeNav.tsx <<'EOF'
"use client";

import Link from "next/link";
import { useState } from "react";
import { ChevronDown, Menu, Search, X } from "lucide-react";
import { useLanguage } from "@/i18n/LanguageProvider";
import LanguageSwitcher from "@/components/LanguageSwitcher";

const services = [
  ["Find Doctors", "/doctors"], ["Hospitals", "/hospitals"], ["Pharmacy", "/medicines"], ["Diagnostics", "/diagnostics"],
  ["Ambulance", "/ambulance"], ["Blood Bank", "/blood-bank"], ["Telemedicine", "/telemedicine"], ["Home Care", "/home-care"],
];

export default function HomeNav({ logo }: { logo?: string | null }) {
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  const link = "hover:text-blue-600 transition-colors";
  return (
    <nav className="fixed top-0 w-full z-50 bg-white/90 backdrop-blur-md shadow-sm">
      <div className="max-w-6xl mx-auto px-4 h-16 md:h-20 flex items-center justify-between gap-3">
        <Link href="/" className="min-w-0">
          <img src={logo || "/logo.png"} alt="Tshastho" className="h-8 md:h-11 w-auto object-contain" />
        </Link>
        <div className="hidden md:flex items-center gap-4 lg:gap-8 text-sm font-semibold text-blue-950">
          <Link href="/" className="text-blue-600 border-b-2 border-blue-600 py-1">{t("w.Home", "Home")}</Link>
          <div className="relative group">
            <button type="button" className={`flex items-center gap-1 py-2 ${link}`}>{t("w.Services", "Services")} <ChevronDown size={14} /></button>
            <div className="invisible opacity-0 group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100 transition absolute left-0 top-full w-48 p-2 rounded-2xl bg-white shadow-xl">
              {services.map(([label, href]) => (
                <Link key={href} href={href} className="block px-3 py-2 rounded-lg hover:bg-blue-50">{t("w." + label, label)}</Link>
              ))}
            </div>
          </div>
          <Link href="/about" className={link}>{t("w.About", "About")}</Link>
          <Link href="/doctors" className={link}>{t("w.Doctors", "Doctors")}</Link>
          <Link href="/contact" className={link}>{t("w.Contact", "Contact")}</Link>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Link href="/doctors" aria-label="Search" className="hidden lg:block p-2 text-blue-700"><Search size={20} /></Link>
          <LanguageSwitcher />
          <Link href="/login" className="px-3 md:px-5 py-2 rounded-full md:bg-sky-50 text-sm font-bold text-blue-950">{t("nav.login")}</Link>
          <Link href="/register" className="px-4 md:px-6 py-2.5 rounded-full bg-blue-600 text-white text-sm font-bold shadow-lg shadow-blue-600/30">{t("nav.signup")}</Link>
          <button type="button" aria-label="Menu" aria-expanded={open} onClick={() => setOpen(!open)} className="md:hidden p-2 rounded-xl bg-slate-100">
            {open ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>
      {open && (
        <div className="md:hidden grid grid-cols-2 gap-2 p-4 border-t border-slate-100">
          {[...services, ["About", "/about"], ["Contact", "/contact"]].map(([label, href]) => (
            <Link key={href} href={href} onClick={() => setOpen(false)} className="px-4 py-3 rounded-xl bg-slate-50 text-sm font-semibold">{t("w." + label, label)}</Link>
          ))}
        </div>
      )}
    </nav>
  );
}
EOF

cat > src/components/home/HomeAbout.tsx <<'EOF'
"use client";

import Link from "next/link";
import { ArrowRight, Building2, CircleCheck, Droplets, Pill, Stethoscope } from "lucide-react";
import { useLanguage } from "@/i18n/LanguageProvider";

const points = ["Find Doctors & Hospitals", "Easy Online Booking", "Video Consultation"];
const cards = [
  { title: "Doctors", desc: "Book appointments", href: "/doctors", Icon: Stethoscope },
  { title: "Hospitals", desc: "Find and book", href: "/hospitals", Icon: Building2 },
  { title: "Pharmacy", desc: "Order medicine", href: "/medicines", Icon: Pill },
  { title: "Blood Bank", desc: "Find donors", href: "/blood-bank", Icon: Droplets },
];

export default function HomeAbout() {
  const { t } = useLanguage();
  return (
    <section className="bg-gradient-to-b from-sky-50 to-white py-10">
      <div className="max-w-6xl mx-auto px-4 grid md:grid-cols-[1fr_1.1fr_0.8fr] gap-6 items-center">
        <div>
          <span className="inline-block px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold">{t("w.About Tshastho", "About Tshastho")}</span>
          <h2 className="mt-3 text-2xl lg:text-3xl font-black leading-tight text-blue-950">{t("w.Everything You Need for Better Healthcare", "Everything You Need for Better Healthcare")}</h2>
          <p className="mt-3 text-sm text-slate-600">{t("w.about.text", "Tshastho connects you with healthcare services, making your life easier and healthier.")}</p>
          <ul className="mt-4 space-y-2">
            {points.map((p) => (
              <li key={p} className="flex items-center gap-2 text-sm font-semibold text-blue-950"><CircleCheck size={18} className="text-emerald-600" />{t("w." + p, p)}</li>
            ))}
          </ul>
          <Link href="/about" className="mt-5 inline-flex items-center gap-2 px-6 py-3 rounded-full bg-blue-600 text-white text-sm font-bold shadow-lg shadow-blue-600/30">{t("w.Learn More", "Learn More")} <ArrowRight size={16} /></Link>
        </div>
        <div aria-hidden="true" className="min-h-64 md:min-h-80 rounded-[40%] bg-gradient-to-br from-blue-500 to-emerald-400 bg-cover bg-center shadow-xl shadow-blue-500/20"
          style={{ backgroundImage: "url('/images/about-family.webp'), linear-gradient(135deg, #3b82f6, #34d399)" }} />
        <div className="rounded-3xl bg-white p-3 shadow-xl shadow-blue-900/10 divide-y divide-slate-100">
          {cards.map(({ title, desc, href, Icon }) => (
            <Link key={href} href={href} className="flex items-center gap-3 p-3">
              <span className="w-11 h-11 shrink-0 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center"><Icon size={22} /></span>
              <span><span className="block font-black text-blue-950">{t("w." + title, title)}</span><span className="block text-xs text-slate-500">{t("w." + desc, desc)}</span></span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
EOF

cat > src/components/home/HomeHowGlobal.tsx <<'EOF'
"use client";

import Link from "next/link";
import { ArrowRight, CalendarCheck, Globe, Plane, Search, Video } from "lucide-react";
import { useLanguage } from "@/i18n/LanguageProvider";

const steps = [
  { n: 1, Icon: Search, color: "bg-blue-600" },
  { n: 2, Icon: CalendarCheck, color: "bg-emerald-500" },
  { n: 3, Icon: Video, color: "bg-sky-500" },
];

export default function HomeHowGlobal() {
  const { t } = useLanguage();
  return (
    <section className="bg-white py-8">
      <div className="max-w-6xl mx-auto px-4 grid md:grid-cols-2 gap-5">
        <div className="rounded-3xl bg-gradient-to-br from-sky-50 to-blue-50 p-6 shadow-lg shadow-blue-900/5 text-center">
          <h2 className="text-2xl font-black text-blue-950">{t("how.title")}</h2>
          <p className="mt-1 text-sm text-slate-600">{t("how.sub")}</p>
          <div className="mt-6 grid grid-cols-3 gap-3">
            {steps.map(({ n, Icon, color }) => (
              <div key={n}>
                <span className={`mx-auto w-14 h-14 rounded-2xl ${color} text-white flex items-center justify-center shadow-lg`}><Icon size={26} /></span>
                <h3 className="mt-3 text-sm font-black text-blue-950">{t("how.s" + n)}</h3>
                <p className="mt-1 text-xs text-slate-500">{t("how.d" + n)}</p>
              </div>
            ))}
          </div>
        </div>
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-blue-950 via-blue-800 to-sky-600 p-6 md:p-8 text-white shadow-xl">
          <Globe aria-hidden="true" strokeWidth={0.6} className="absolute -right-10 -bottom-10 w-64 h-64 text-sky-300/50" />
          <Plane aria-hidden="true" className="absolute right-6 top-6 w-10 h-10 text-white/70" />
          <div className="relative max-w-xs">
            <h2 className="text-2xl lg:text-3xl font-black leading-tight">{t("glob.h1")} {t("glob.h2")}</h2>
            <p className="mt-3 text-sm text-blue-100">{t("glob.p")}</p>
            <Link href="/international" className="mt-5 inline-flex items-center gap-2 px-6 py-3 rounded-full bg-white text-blue-950 text-sm font-bold">{t("glob.cta")} <ArrowRight size={16} /></Link>
          </div>
        </div>
      </div>
    </section>
  );
}
EOF

cat > src/components/home/HomeFooter.tsx <<'EOF'
"use client";

import Link from "next/link";
import { HeartPulse, MapPin, Phone } from "lucide-react";
import { useLanguage } from "@/i18n/LanguageProvider";

const columns = [
  { title: "Quick Links", links: [["Home", "/"], ["About", "/about"], ["Contact", "/contact"]] },
  { title: "Our Services", links: [["Doctors", "/doctors"], ["Hospitals", "/hospitals"], ["Diagnostics", "/diagnostics"], ["Medicines", "/medicines"], ["Ambulance", "/ambulance"], ["Blood Bank", "/blood-bank"]] },
  { title: "Support", links: [["Privacy Policy", "/privacy"], ["Terms of Service", "/terms"]] },
];

export default function HomeFooter({ logo, hotline }: { logo?: string | null; hotline: string }) {
  const { t } = useLanguage();
  return (
    <footer className="bg-gradient-to-br from-blue-950 via-blue-900 to-emerald-700 text-blue-100 pt-10 pb-6">
      <div className="max-w-6xl mx-auto px-4">
        <div className="grid grid-cols-2 md:grid-cols-5 gap-6">
          <div className="col-span-2 md:col-span-1">
            <img src={logo || "/logo.png"} alt="Tshastho" className="h-11 object-contain bg-white rounded-xl px-3 py-1.5" />
            <p className="mt-3 text-sm">{t("foot.tag")}</p>
          </div>
          {columns.map((c) => (
            <div key={c.title}>
              <h4 className="mb-3 text-sm font-bold text-white">{t("w." + c.title, c.title)}</h4>
              <ul className="space-y-2 text-sm">
                {c.links.map(([label, href]) => (<li key={href}><Link href={href} className="hover:text-white">{t("w." + label, label)}</Link></li>))}
              </ul>
            </div>
          ))}
          <div className="text-sm space-y-3">
            <h4 className="font-bold text-white">{t("w.Contact Us", "Contact Us")}</h4>
            {hotline && <a href={`tel:${hotline}`} className="flex items-center gap-2"><Phone size={16} />{hotline}</a>}
            <p className="flex items-center gap-2"><MapPin size={16} />{t("w.Rajshahi, Bangladesh", "Rajshahi, Bangladesh")}</p>
            <p className="flex items-center gap-2 pt-2 font-black text-white"><HeartPulse size={34} className="text-emerald-300 shrink-0" />{t("w.A Healthier Bangladesh Together", "A Healthier Bangladesh Together")}</p>
          </div>
        </div>
        <div className="mt-8 pt-5 border-t border-white/15 flex flex-col md:flex-row justify-between gap-2 text-sm text-center">
          <p>© {new Date().getFullYear()} Tshastho. {t("foot.rights")}</p>
          <p>{t("foot.slogan")}</p>
        </div>
      </div>
    </footer>
  );
}
EOF

node <<'EOF'
const fs = require("fs");
const f = "src/app/page.tsx";
let s = fs.readFileSync(f, "utf8");
function swap(start, end, body) {
  const a = s.indexOf(start), b = s.indexOf(end, a + 1);
  if (a < 0 || b < 0) throw new Error("Marker paini: " + start);
  s = s.slice(0, a) + body + s.slice(b);
}
const done = s.includes("<HomeNav ");
if (!done) {
  swap("{/* Premium Glassmorphism Navbar */}", "{/* Hero Section */}",
    "{/* Premium Glassmorphism Navbar */}\n      <HomeNav logo={branding.logo} />\n\n      ");
  swap("{/* How It Works Section */}", "{/* Top Doctors Section",
    "<HomeAbout />\n\n      {/* How It Works Section */}\n      <HomeHowGlobal />\n\n      ");
  swap("{/* Global Healthcare CTA */}", "{/* Footer */}", "");
  const a = s.indexOf("{/* Footer */}"), b = s.indexOf("</footer>", a);
  if (a < 0 || b < 0) throw new Error("Footer paini");
  s = s.slice(0, a) + "{/* Footer */}\n      <HomeFooter logo={branding.logo} hotline={hotline} />" + s.slice(b + "</footer>".length);
  // shudhu verified doctor dekhabe
  s = s.replace("{topDoctors.length >= 3 && (", '{topDoctors.filter((d: any) => d.verificationStatus === "VERIFIED").length >= 3 && (');
  s = s.replace("{topDoctors.slice(0, 8)", '{topDoctors.filter((d: any) => d.verificationStatus === "VERIFIED").slice(0, 8)');
  const imports = ["HomeNav", "HomeAbout", "HomeHowGlobal", "HomeFooter"]
    .map((n) => `import ${n} from "@/components/home/${n}";`).join("\n");
  s = s.replace('"use client";', '"use client";\n\n' + imports);
  fs.writeFileSync(f, s);
}
console.log("Done");
EOF
