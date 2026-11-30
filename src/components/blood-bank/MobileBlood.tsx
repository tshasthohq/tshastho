"use client";
import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { ArrowRight, Building2, Check, ChevronDown, Clock, Droplet, Headphones, HeartHandshake, MapPin, Phone, Search } from "lucide-react";
import { Caveat } from "next/font/google";
import { GROUPS } from "@/lib/bd-locations";
import { ago, hoursText, joinAddr } from "@/lib/blood-bank-ui";

// Shudhu phone view (md er niche). Desktop er layout page.tsx e ache.
const script = Caveat({ subsets: ["latin"], weight: "700" });
const IMG = "/images/blood";
const BOX = "bg-white rounded-2xl border border-slate-100 shadow-[0_4px_18px_rgb(30,64,175,0.08)]";
type Tr = (k: string, fb: string) => string;

export function MobileHero({ tr, requestHref }: { tr: Tr; requestHref: string }) {
  return (
    <header className="md:hidden relative overflow-hidden bg-gradient-to-b from-sky-200 via-sky-100 to-sky-50">
      <img src={`${IMG}/hero.webp`} alt="" className="absolute top-0 left-[64%] h-[max(210px,40vw)] w-auto max-w-none -translate-x-[69%] [mask-image:linear-gradient(to_bottom,black_72%,transparent)]" />
      <div aria-hidden="true" className="absolute inset-y-0 left-0 w-3/4 bg-gradient-to-r from-white via-white/65 to-transparent" />
      <svg aria-hidden="true" className="absolute bottom-0 left-0 w-full h-12" viewBox="0 0 390 48" preserveAspectRatio="none">
        <path d="M0 46C90 48 150 30 235 30C305 30 345 22 390 4V48H0Z" className="fill-emerald-400/60" />
        <path d="M0 48C110 42 190 46 270 38C325 32 360 30 390 22V48H0Z" className="fill-blue-500/40" />
      </svg>
      <p aria-hidden="true" className={`${script.className} absolute top-6 right-1 -rotate-6 text-center text-[clamp(13px,3.9vw,18px)] leading-none text-blue-950 [text-shadow:0_0_8px_white,0_0_3px_white]`}>
        Give Blood<br />Give Hope <span className="text-red-600">♥</span>
      </p>
      <div className="relative px-4 pt-2.5 pb-8">
        <span className="inline-flex items-center gap-1 pl-1.5 pr-2.5 py-0.5 rounded-full bg-red-100 text-red-700 text-[10px] font-bold">
          <img src={`${IMG}/drop.webp`} alt="" className="w-4 h-4 mix-blend-multiply" />{tr("bb.brand", "Tshastho Blood Bank")}
        </span>
        <h1 className="mt-1.5 text-[clamp(24px,7.4vw,32px)] font-black leading-[1.12] tracking-tight text-blue-950">
          <span className="block">{tr("bb.hero1", "Donate Blood.")}</span>
          <span className="block text-emerald-600">{tr("bb.hero2", "Save Lives.")}</span>
        </h1>
        <p className="mt-1 max-w-[46vw] text-[11px] leading-snug font-semibold text-blue-950">{tr("bb.heroSub", "Find blood banks, search donors and request blood across Bangladesh.")}</p>
        <div className="flex gap-2 mt-3">
          <Link href={requestHref} className="inline-flex items-center gap-1.5 whitespace-nowrap bg-gradient-to-r from-red-600 to-rose-600 text-white font-bold text-xs h-10 px-3.5 rounded-full shadow-lg shadow-red-600/30 active:scale-95 transition">
            <Droplet size={15} className="fill-white" />{tr("bb.reqBtn", "Request blood")}<ArrowRight size={14} className="max-[379px]:hidden" />
          </Link>
          <Link href="/blood-bank/donate" className="inline-flex items-center gap-1.5 whitespace-nowrap bg-white text-blue-950 font-bold text-xs h-10 px-3.5 rounded-full shadow-lg active:scale-95 transition">
            <HeartHandshake size={16} className="text-blue-600" />{tr("bb.donor", "Become a Donor")}<ArrowRight size={14} className="max-[379px]:hidden" />
          </Link>
        </div>
      </div>
    </header>
  );
}

function Pick({ label, icon, value, onChange, children }: { label: string; icon: ReactNode; value: string; onChange: (v: string) => void; children: ReactNode }) {
  return (
    <div className="relative min-w-0">
      <span className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none">{icon}</span>
      <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)}
        className="appearance-none w-full h-11 pl-9 pr-8 truncate bg-white text-blue-950 border border-blue-100 rounded-full text-[13px] font-bold shadow-sm outline-none focus:ring-2 focus:ring-blue-400">
        {children}
      </select>
      <ChevronDown size={15} className="absolute right-3 top-1/2 -translate-y-1/2 text-blue-950 pointer-events-none" />
    </div>
  );
}

type SearchProps = {
  tr: Tr;
  group: string; setGroup: (v: string) => void;
  division: string; setDivision: (v: string) => void; divisions: string[];
  district: string; setDistrict: (v: string) => void; districts: string[];
  area: string; setArea: (v: string) => void; areas: string[];
  dotOf: (g: string) => string;
  onSearch: () => void;
};

export function MobileSearch(p: SearchProps) {
  const { tr } = p;
  return (
    <section aria-label={tr("bb.findBank", "Find Blood Bank")} className="md:hidden relative z-10 px-3 -mt-3">
      <div className={`p-3 ${BOX}`}>
        <div className="flex items-center gap-2 mb-2.5">
          <Search size={20} strokeWidth={2.6} className="text-blue-950" />
          <h2 className="flex-1 font-black text-[17px] text-blue-950">{tr("bb.findBank", "Find Blood Bank")}</h2>
          <Link href="/blood-bank/banks" className="inline-flex items-center gap-1 h-8 px-3 rounded-full border border-blue-100 shadow-sm text-xs font-bold text-blue-700">
            <MapPin size={14} />{tr("bb.nearMe", "Near me")}
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Pick label={tr("bb.selGroup", "Select blood group")} value={p.group} onChange={p.setGroup} icon={<Droplet size={16} className="text-red-600 fill-red-600" />}>
            <option value="">{tr("bb.bloodGroup", "Blood group")}</option>
            {GROUPS.map((g) => <option key={g.v} value={g.v}>{g.l}</option>)}
          </Pick>
          <Pick label={tr("bb.division", "Division")} value={p.division} onChange={p.setDivision} icon={<Building2 size={16} className="text-blue-600" />}>
            <option value="">{tr("bb.division", "Division")}</option>
            {p.divisions.map((d) => <option key={d} value={d}>{d}</option>)}
          </Pick>
          <Pick label={tr("bb.district", "District")} value={p.district} onChange={p.setDistrict} icon={<MapPin size={16} className="text-blue-600" />}>
            <option value="">{tr("bb.district", "District")}</option>
            {p.districts.map((d) => <option key={d} value={d}>{d}</option>)}
          </Pick>
          <Pick label={tr("bb.area", "Area")} value={p.area} onChange={p.setArea} icon={<MapPin size={16} className="text-blue-600" />}>
            <option value="">{tr("bb.area", "Area")}</option>
            {p.areas.map((a) => <option key={a} value={a}>{a}</option>)}
          </Pick>
        </div>
        <button type="button" onClick={p.onSearch} className="mt-2.5 w-full h-12 flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-blue-600 to-blue-500 text-white font-bold text-sm shadow-lg shadow-blue-600/30 active:scale-95 transition">
          <Search size={19} />{tr("bb.searchBank", "Search Blood Bank")}
        </button>
      </div>

      <div className="mt-2.5 flex items-center gap-2 rounded-2xl bg-blue-100/60 border border-blue-100 p-2">
        <p className="shrink-0 flex flex-col items-center gap-0.5 w-[68px] text-[11px] leading-tight text-center font-black text-blue-950">
          <img src={`${IMG}/drop.webp`} alt="" className="w-7 h-7 mix-blend-multiply" />{tr("bb.groups", "Blood Groups")}
        </p>
        <div className="flex-1 grid grid-cols-4 gap-1.5">
          {GROUPS.map((g) => {
            const on = p.group === g.v, dot = p.dotOf(g.v);
            return (
              <button key={g.v} type="button" aria-pressed={on} onClick={() => p.setGroup(on ? "" : g.v)}
                className={`relative h-9 rounded-full text-[13px] font-extrabold shadow-sm transition ${on ? "bg-red-600 text-white" : "bg-white text-blue-950 border border-blue-100"}`}>
                {g.l}
                {dot && <i aria-label={tr("bb.inStock", "In stock")} className={`absolute top-1 right-1.5 w-1.5 h-1.5 rounded-full ${dot}`} />}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function Slide({ bank: b, group, tr }: { bank: any; group: string; tr: Tr }) {
  const href = `/blood-bank/banks/${b.id}`;
  const picked = GROUPS.find((g) => g.v === group);
  const have = GROUPS.filter((g) => b.stock?.[g.v] && b.stock[g.v] !== "OUT");
  const st: string = picked ? b.stock?.[picked.v] || "OUT" : "";
  const box = !b.stockUpdatedAt
    ? { c: "bg-slate-100 text-slate-500", t: tr("bb.stock", "Stock"), s: tr("bb.notUpd", "Not updated") }
    : picked
      ? st === "OUT"
        ? { c: "bg-red-50 text-red-600", t: tr("bb.none", "None"), s: picked.l }
        : { c: st === "LOW" ? "bg-amber-50 text-amber-700" : "bg-emerald-50 text-emerald-700", t: st === "LOW" ? tr("bb.low", "Low") : tr("bb.avail", "Available"), s: `${picked.l}${b.units?.[picked.v] ? `: ${b.units[picked.v]}` : ""}` }
      : have.length
        ? have.every((g) => b.stock[g.v] === "LOW")
          ? { c: "bg-amber-50 text-amber-700", t: tr("bb.low", "Low"), s: have.map((g) => g.l).join(", ") }
          : { c: "bg-emerald-50 text-emerald-700", t: tr("bb.avail", "Available"), s: have.map((g) => g.l).join(", ") }
        : { c: "bg-red-50 text-red-600", t: tr("bb.outAll", "Out of stock"), s: "" };
  const stale = b.stockUpdatedAt && Date.now() - new Date(b.stockUpdatedAt).getTime() > 86400000;
  return (
    <article className={`snap-center shrink-0 w-full flex gap-2 p-2 ${BOX}`}>
      <Link href={href} aria-label={b.name} className="shrink-0 w-[clamp(72px,23vw,104px)] rounded-xl bg-gradient-to-b from-sky-100 to-blue-100 flex items-center justify-center">
        <img src={`${IMG}/bank.webp`} alt="" className="w-[92%] mix-blend-multiply" />
      </Link>
      <div className="flex-1 min-w-0 py-0.5">
        <span className={`inline-flex items-center gap-1 max-w-full text-[10px] font-bold px-2 py-0.5 rounded-full ${b.isOpen ? "bg-emerald-100 text-emerald-700" : "bg-slate-100 text-slate-500"}`}>
          <Clock size={10} className="shrink-0" /><span className="truncate">{b.isOpen ? (b.is24h ? tr("bb.h24", "24 hours") : hoursText(b)) : tr("bb.closed", "Closed now")}</span>
        </span>
        <Link href={href} className="block"><h3 className="mt-1 text-[13px] leading-tight font-black text-blue-950 line-clamp-3 break-words">{b.name}</h3></Link>
        <p className="mt-1 flex items-start gap-1 text-[11px] leading-tight text-blue-950/80"><MapPin size={12} className="text-blue-600 shrink-0" /><span className="line-clamp-2">{joinAddr(b.area, b.district)}</span></p>
        {b.phone && <p className="mt-1 flex items-center gap-1 text-[11px] text-blue-950/80"><Phone size={12} className="text-blue-600 shrink-0" /><span className="truncate">{b.phone}</span></p>}
      </div>
      <div className="shrink-0 w-[clamp(92px,27vw,116px)] border-l border-slate-100 pl-2 flex flex-col justify-center gap-1.5">
        <div className={`rounded-xl px-1 py-1.5 text-center ${box.c}`}>
          <p className="flex items-center justify-center gap-0.5 text-[11px] font-black leading-tight"><Droplet size={12} className="fill-current shrink-0" />{box.t}</p>
          {box.s && <p className="text-[10px] font-extrabold leading-tight mt-0.5">{box.s}</p>}
          {b.stockUpdatedAt && <p className={`text-[9px] font-semibold mt-0.5 ${stale ? "text-amber-600" : "text-slate-500"}`}>{ago(b.stockUpdatedAt)}</p>}
        </div>
        <Link href={href} className="h-8 flex items-center justify-center gap-0.5 rounded-full border border-blue-300 text-blue-700 text-[11px] font-bold whitespace-nowrap">{tr("bb.details", "Details")}<ArrowRight size={12} /></Link>
        {b.phone && <a href={`tel:${b.phone}`} className="h-8 flex items-center justify-center gap-1 rounded-full bg-blue-600 text-white text-[11px] font-bold whitespace-nowrap">{tr("bb.call", "Call")}<Phone size={12} /></a>}
      </div>
    </article>
  );
}

type DirProps = { tr: Tr; banks: any[]; group: string; state: "loading" | "ready" | "error"; filtered: boolean; onClear: () => void };

export function MobileDirectory({ tr, banks, group, state, filtered, onClear }: DirProps) {
  const [at, setAt] = useState(0);
  const key = banks.map((b) => b.id).join();
  return (
    <section id="bank-directory-m" className="md:hidden order-1 min-w-0 scroll-mt-20">
      <div className="flex items-center gap-2 mb-2">
        <img src={`${IMG}/bank.webp`} alt="" className="w-8 h-8 mix-blend-multiply" />
        <h2 className="flex-1 font-black text-base text-blue-950">{tr("bb.dirTitle", "Blood Bank Directory")}</h2>
        <Link href="/blood-bank/banks" className="inline-flex items-center gap-1 text-xs font-bold text-blue-600 py-1">{tr("bb.viewAll", "View all")}<ArrowRight size={14} /></Link>
      </div>
      {state === "loading" ? (
        <div className="h-36 rounded-2xl bg-slate-100 animate-pulse" />
      ) : state === "error" ? (
        <p className="text-sm font-semibold text-amber-700 bg-amber-50 rounded-xl p-4">{tr("bb.bankErr", "Could not load blood banks. Please refresh the page.")}</p>
      ) : banks.length === 0 ? (
        <div className={`text-center p-4 ${BOX}`}>
          <p className="font-bold text-slate-700 text-sm">{tr("bb.noBankHere", "No blood bank listed for this search yet")}</p>
          {filtered && <button type="button" onClick={onClear} className="mt-2 text-xs font-bold text-blue-600">{tr("bb.seeAll", "See all blood banks")}</button>}
        </div>
      ) : (
        <>
          {/* key: filter bodlale prothom card theke shuru */}
          <div key={key} onScroll={(e) => setAt(Math.round(e.currentTarget.scrollLeft / (e.currentTarget.clientWidth + 12)))}
            className="flex gap-3 overflow-x-auto snap-x snap-mandatory -mx-1 px-1 py-1 [scrollbar-width:none]">
            {banks.map((b) => <Slide key={b.id} bank={b} group={group} tr={tr} />)}
          </div>
          {banks.length > 1 && (
            <div aria-hidden="true" className="flex justify-center gap-2 mt-1.5">
              {banks.map((b, i) => <span key={b.id} className={`w-2 h-2 rounded-full ${i === Math.min(at, banks.length - 1) ? "bg-blue-600" : "bg-blue-200"}`} />)}
            </div>
          )}
        </>
      )}
      {state === "ready" && banks.length < 3 && (
        <Link href="/register/blood-bank" className="mt-2 flex items-center justify-center gap-1 text-xs font-semibold text-slate-500">
          {tr("bb.runBank", "Run a blood bank?")} <span className="font-bold text-blue-600">{tr("bb.register", "Register")}</span><ArrowRight size={13} className="text-blue-600" />
        </Link>
      )}
    </section>
  );
}

export function MobileEmergency({ tr, requestHref }: { tr: Tr; requestHref: string }) {
  return (
    <section className="md:hidden order-2 relative overflow-hidden flex items-center gap-2 rounded-2xl border border-red-200 bg-gradient-to-r from-red-50 to-rose-100 py-3 px-2 shadow-sm">
      <svg aria-hidden="true" className="absolute right-20 bottom-0 w-28 h-14 text-red-300/60" viewBox="0 0 112 56" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round"><path d="M0 40H30L38 24L48 50L60 6L70 46L78 34H112" /></svg>
      <img src={`${IMG}/siren.webp`} alt="" className="relative w-[52px] h-[52px] shrink-0 mix-blend-multiply" />
      <div className="relative flex-1 min-w-0">
        <h2 className="font-black text-[13px] leading-tight text-red-600">{tr("bb.emQ", "Emergency Blood Request?")}</h2>
        <p className="text-[11px] leading-tight font-semibold text-blue-950/80 mt-0.5">{tr("bb.emSub", "Need blood urgently? Post your request now.")}</p>
        <a href="tel:999" className="inline-flex items-center gap-1 mt-1 text-[11px] font-bold text-red-700"><Phone size={11} />{tr("bb.call999", "Life at risk? Call 999")}</a>
      </div>
      <Link href={requestHref} className="relative shrink-0 inline-flex items-center gap-1 h-10 px-3 rounded-full bg-red-600 text-white text-xs font-bold whitespace-nowrap shadow-lg shadow-red-600/30 active:scale-95 transition">{tr("bb.postReq", "Post request")}<ArrowRight size={13} /></Link>
    </section>
  );
}

export function MobileDonor({ tr, onSearch }: { tr: Tr; onSearch: () => void }) {
  return (
    <section id="find-donor" className="md:hidden order-3 scroll-mt-20">
      <div className="flex items-center gap-2 mb-2">
        <img src={`${IMG}/people.webp`} alt="" className="w-8 h-8 mix-blend-multiply" />
        <h2 className="flex-1 font-black text-base text-blue-950">{tr("bb.findDonor", "Find a Donor")}</h2>
        <button type="button" onClick={onSearch} className="inline-flex items-center gap-1 text-xs font-bold text-blue-600 py-1">{tr("bb.viewMore", "View more")}<ArrowRight size={14} /></button>
      </div>
      <div className="relative overflow-hidden flex items-stretch min-h-[132px] rounded-2xl border border-emerald-100 bg-gradient-to-r from-white via-emerald-50 to-emerald-100 shadow-sm">
        <div className="relative shrink-0 w-[clamp(84px,25vw,120px)]">
          <img src={`${IMG}/donor-polo.webp`} alt="" className="absolute bottom-0 left-1/2 -translate-x-1/2 h-[126px] w-auto max-w-none mix-blend-multiply" />
        </div>
        <div className="flex-1 min-w-0 flex flex-col justify-center py-2 pr-2">
          <p className="text-[12px] leading-snug font-bold text-blue-950">{tr("bb.donorLine", "Search donors by group and district.")}</p>
          <button type="button" onClick={onSearch} className="mt-2 w-full h-10 flex items-center justify-center gap-1 rounded-full bg-gradient-to-r from-emerald-600 to-green-600 text-white text-xs font-bold whitespace-nowrap shadow-lg shadow-emerald-600/30 active:scale-95 transition">
            <Search size={15} />{tr("bb.searchDonor", "Search donor")}
          </button>
        </div>
        <ul className="shrink-0 w-[clamp(98px,28vw,128px)] my-3 border-l border-emerald-200 pl-2 pr-1.5 flex flex-col justify-center gap-2">
          {[tr("bb.d1", "Available donors only"), tr("bb.d2", "Phone not listed"), tr("bb.d3", "Report fake profiles")].map((x) => (
            <li key={x} className="flex items-center gap-1.5 text-[10px] leading-tight font-bold text-blue-950">
              <span className="w-4 h-4 rounded-full bg-emerald-600 text-white flex items-center justify-center shrink-0"><Check size={10} strokeWidth={4} /></span>{x}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function MobileTiles({ tr }: { tr: Tr }) {
  const tiles: [string, string, string][] = [
    ["/blood-bank/banks", "bank", tr("bb.banks", "Blood banks")],
    ["/blood-bank/camps", "bag", tr("bb.camps", "Donation camps")],
    ["/blood-bank/me", "shield", tr("bb.profile", "My blood profile")],
    ["/blood-bank/donate", "drop", tr("bb.donor", "Become a Donor")],
  ];
  return (
    <nav aria-label={tr("bb.more", "More in Blood Bank")} className="md:hidden order-5 grid grid-cols-4 gap-2">
      {tiles.map(([href, icon, label]) => (
        <Link key={href} href={href} className={`flex flex-col items-center text-center gap-1 px-1 py-2.5 active:scale-95 transition ${BOX}`}>
          <img src={`${IMG}/${icon}.webp`} alt="" className="w-11 h-11 mix-blend-multiply" />
          <span className="text-[11px] leading-tight font-extrabold text-blue-950">{label}</span>
        </Link>
      ))}
    </nav>
  );
}

export function FloatingCall({ phone, tr }: { phone: string; tr: Tr }) {
  // prothom screen e kono button jeno dheke na jay, tai ektu scroll korle ashe
  const [show, setShow] = useState(false);
  useEffect(() => {
    const check = () => setShow(window.scrollY > 320);
    check();
    window.addEventListener("scroll", check, { passive: true });
    return () => window.removeEventListener("scroll", check);
  }, []);
  if (!phone || !show) return null;
  return (
    <a href={`tel:${phone}`} aria-label={tr("bb.hotline", "Call our hotline")} className="md:hidden fixed right-3 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-30 w-12 h-12 rounded-full bg-blue-600 text-white ring-4 ring-white/80 shadow-xl shadow-blue-600/40 flex items-center justify-center active:scale-90 transition">
      <Headphones size={22} />
    </a>
  );
}
