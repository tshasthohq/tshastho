"use client";

import HomeReviews from "@/components/home/HomeReviews";

import HomeNav from "@/components/home/HomeNav";
import HomeAbout from "@/components/home/HomeAbout";
import HomeHowGlobal from "@/components/home/HomeHowGlobal";
import HomeFooter from "@/components/home/HomeFooter";

import HomeServices from "@/components/home/HomeServices";

import HomeHero from "@/components/home/HomeHero";

import Link from "next/link";
import { useState, useEffect } from "react";
import { useLanguage } from "@/i18n/LanguageProvider";
import { SOON_ROUTES } from "@/lib/soon";
import { useScrollReveal } from "@/hooks/useScrollReveal";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import { useRouter } from "next/navigation";
import { 
  Stethoscope, Building2, Pill, TestTube, Ambulance, Droplets, 
  Home, Globe, ClipboardList, Activity, ShieldCheck, Video, Syringe, Search, Star, ArrowRight, Menu, X 
} from "lucide-react";
import { useBranding } from "@/hooks/useBranding";

export default function HomePage() {
  const { branding } = useBranding();
  const [menuOpen, setMenuOpen] = useState(false);
  const router = useRouter();
  const [query, setQuery] = useState("");
  const { t } = useLanguage();
  const [topDoctors, setTopDoctors] = useState<any[]>([]);
  const [hotline, setHotline] = useState("");
  useEffect(() => {
    fetch("/api/settings/public")
      .then((r) => (r.ok ? r.json() : {}))
      .then((d: any) => setHotline(d.hotlineNumber || d.settings?.hotlineNumber || d.data?.hotlineNumber || ""))
      .catch(() => {});
  }, []);
  useEffect(() => {
    fetch("/api/doctors?limit=8&lite=1")
      .then((r) => (r.ok ? r.json() : []))
      .then((d) => {
        const list = Array.isArray(d) ? d : d.doctors || d.data || [];
        setTopDoctors(list);
      })
      .catch(() => {});
  }, []);
  const go = () => {
    const q = query.trim();
    router.push(q ? `/doctors?q=${encodeURIComponent(q)}` : "/doctors");
  };

  const services = [
    { title: "Doctors", icon: Stethoscope, desc: "Book Appointment", href: "/doctors" },
    { title: "Hospitals", icon: Building2, desc: "Find & Book", href: "/hospitals" },
    { title: "Pharmacies", icon: Pill, desc: "Buy Medicine", href: "/medicines" },
    { title: "Diagnostics", icon: TestTube, desc: "Book Tests", href: "/diagnostics" },
    { title: "Ambulance", icon: Ambulance, desc: "Emergency Ride", href: "/ambulance" },
    { title: "Blood Bank", icon: Droplets, desc: "Find Donors", href: "/blood-bank" },
    { title: "Home Care", icon: Home, desc: "Nursing & Care", href: "/home-care" },
    { title: "International", icon: Globe, desc: "Global Hospitals", href: "/international" },
    { title: "Packages", icon: ClipboardList, desc: "Checkup Offers", href: "/packages" },
    { title: "Equipment", icon: Activity, desc: "Rent or Buy", href: "/equipment" },
    { title: "Insurance", icon: ShieldCheck, desc: "Coverage Plans", href: "/insurance" },
    { title: "Telemedicine", icon: Video, desc: "Video Consult", href: "/telemedicine" },
    { title: "Vaccination", icon: Syringe, desc: "Book Vaccine", href: "/vaccination" },
  ];

  const doctors = [
    { name: "Dr. Sarah Mitchell", specialty: "Cardiologist", rating: 4.9, image: "https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&q=80&w=300&h=300" },
    { name: "Prof. James Wilson", specialty: "Orthopedic", rating: 4.8, image: "https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?auto=format&fit=crop&q=80&w=300&h=300" },
    { name: "Dr. Aisha Rahman", specialty: "Neurologist", rating: 4.7, image: "https://images.unsplash.com/photo-1594824476967-48c8b964273f?auto=format&fit=crop&q=80&w=300&h=300" },
    { name: "Dr. Michael Chen", specialty: "Pediatrician", rating: 4.8, image: "https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&q=80&w=300&h=300" },
  ];

  useScrollReveal(topDoctors.length);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 font-sans selection:bg-blue-200">
      
      {/* Premium Glassmorphism Navbar */}
      <HomeNav logo={branding.logo} />

      {/* Hero Section */}
      <HomeHero query={query} setQuery={setQuery} go={go} />

      {/* Services Section */}
      <HomeServices services={services} />

      <HomeAbout />

      {/* How It Works Section */}
      <HomeHowGlobal />
      <HomeReviews />

      {/* Top Doctors Section — real data */}
      {topDoctors.filter((d: any) => d.verificationStatus === "VERIFIED").length >= 3 && (
        <section className="py-10 md:py-20 bg-white">
          <div data-reveal className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-end justify-between mb-5 md:mb-12">
              <div>
                <h2 className="text-2xl md:text-4xl font-black text-slate-900 mb-1 md:mb-3">{t("doc.title")}</h2>
                <p className="text-slate-500 text-sm md:text-lg">{t("doc.sub")}</p>
              </div>
              <Link href="/doctors" className="text-blue-600 font-bold flex items-center gap-1 text-sm md:text-base">
                {t("doc.all")} <ArrowRight size={18} />
              </Link>
            </div>
            <div className="flex gap-3 overflow-x-auto snap-x snap-mandatory pb-2 -mx-4 px-4 sm:mx-0 sm:px-0 sm:grid sm:grid-cols-2 lg:grid-cols-4 sm:gap-6 sm:overflow-visible">
              {topDoctors.filter((d: any) => d.verificationStatus === "VERIFIED").slice(0, 8).map((doc: any, i: number) => {
                const name = (doc.displayName || doc.user?.name || doc.fullName || "Doctor").trim();
                const spec = doc.specialty || doc.specialties?.[0]?.name || "";
                const img = doc.user?.avatarUrl || doc.user?.image || doc.image || "";
                const rating = Number(doc.averageRating ?? doc.rating);
                const verified = doc.verificationStatus === "VERIFIED";
                const exp = Number(doc.experience) || 0;
                return (
                  <Link
                    key={doc.id || i}
                    href={`/doctors/${doc.id}`}
                    className="snap-start shrink-0 w-[160px] sm:w-auto bg-white rounded-2xl overflow-hidden border border-slate-100 shadow-sm hover:shadow-lg transition-all"
                  >
                    <div className="relative h-32 sm:h-56 bg-gradient-to-br from-blue-50 to-emerald-50 flex items-center justify-center overflow-hidden">
                      {img ? (
                        <img src={img} alt={name} className="w-full h-full object-cover object-top" loading="lazy" />
                      ) : (
                        <span className="text-4xl font-black text-blue-300">{String(name).replace(/^Dr\.?\s*/i, "").charAt(0).toUpperCase()}</span>
                      )}
                      {rating > 0 && (
                        <div className="absolute top-2 right-2 bg-white/90 backdrop-blur-sm px-2 py-0.5 rounded-full text-xs font-bold text-slate-800 flex items-center gap-1 shadow-sm">
                          <Star size={12} className="text-yellow-500 fill-yellow-500" /> {rating.toFixed(1)}
                        </div>
                      )}
                    </div>
                    <div className="p-3 text-center">
                      <h3 className="font-bold text-sm text-slate-800 truncate">{name}</h3>
                      {spec && <p className="text-xs text-blue-600 font-semibold truncate">{spec}</p>}
                      {(verified || exp > 0) && (
                        <p className="mt-1 text-[11px] text-slate-500 flex items-center justify-center gap-1">
                          {verified && <span className="text-emerald-600 font-bold">✔ {t("doc.verified")}</span>}
                          {exp > 0 && <span>· {exp} {t("doc.yrs")}</span>}
                        </p>
                      )}
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* Footer */}
      <HomeFooter logo={branding.logo} hotline={hotline} />

    </div>
  );
}
