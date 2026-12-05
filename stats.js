const fs = require("fs");
const aboutFile = "src/components/home/HomeAbout.tsx";
const pageFile = "src/app/page.tsx";
const schema = fs.readFileSync("prisma/schema.prisma", "utf8");
let about = fs.readFileSync(aboutFile, "utf8");
let page = fs.readFileSync(pageFile, "utf8");
if (about.includes("HomeStats")) { console.log("Age-i jog kora hoyeche"); process.exit(0); }
const stop = (m) => { console.log(m + "\nKono file bodlano hoyni"); process.exit(1); };

function pick(name, wanted) {
  const m = schema.match(new RegExp("^enum\\s+" + name + "\\s*\\{([^}]*)\\}", "m"));
  const values = m ? m[1].split("\n").map((l) => l.replace(/\/\/.*/, "").trim().split(/\s/)[0]).filter(Boolean) : [];
  const found = wanted.find((w) => values.includes(w));
  console.log(`${name}: ${values.join(", ")} -> ${found || "paini"}`);
  return found;
}
const patient = pick("Role", ["PATIENT", "CUSTOMER", "USER"]);
const hospital = pick("HospitalStatus", ["APPROVED", "ACTIVE", "VERIFIED", "PUBLISHED"]);
if (!patient || !hospital) stop("Upore r enum er line gulor screenshot din.");

const i = about.indexOf('<div className="rounded-3xl bg-white p-3');
const j = about.indexOf("\n      </div>\n    </section>", i);
if (i < 0 || j < 0) stop("About card paini");
if (!page.includes("<HomeHowGlobal />")) stop("page.tsx e jayga paini");
about = about.slice(0, i) + "<HomeStats>\n        " + about.slice(i, j) + "\n        </HomeStats>" + about.slice(j);
about = about.replace('"use client";', '"use client";\n\nimport HomeStats from "@/components/home/HomeStats";');
page = page.replace("<HomeHowGlobal />", "<HomeHowGlobal />\n      <HomeReviews />")
  .replace('"use client";', '"use client";\n\nimport HomeReviews from "@/components/home/HomeReviews";');

const api = `import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// Ei shongkhar niche hole home page e dekhabe na
const MIN = { patients: 100, doctors: 10, hospitals: 5, ratings: 20, reviews: 3 };

const mask = (name?: string | null) => (Array.from((name || "").trim())[0] || "U") + "***";

export async function GET() {
  try {
    const doctorWhere = { isPublic: true, isReported: false };
    const pharmacyWhere = { status: "PUBLISHED", flaggedBy: null };
    const withText = { AND: [{ comment: { not: null } }, { comment: { not: "" } }] };
    const [patients, doctors, hospitals, dr, ph, drList, phList] = await Promise.all([
      prisma.user.count({ where: { role: "${patient}" as any, isActive: true } }),
      prisma.doctor.count({ where: { verificationStatus: "VERIFIED" as any } }),
      prisma.hospital.count({ where: { status: "${hospital}" as any, deletedAt: null } }),
      prisma.doctorReview.aggregate({ where: doctorWhere, _sum: { rating: true }, _count: { _all: true } }),
      prisma.pharmacyReview.aggregate({ where: pharmacyWhere, _sum: { rating: true }, _count: { _all: true } }),
      prisma.doctorReview.findMany({ where: { ...doctorWhere, ...withText }, orderBy: { createdAt: "desc" }, take: 3,
        select: { id: true, rating: true, comment: true, createdAt: true, patient: { select: { name: true } } } }),
      prisma.pharmacyReview.findMany({ where: { ...pharmacyWhere, ...withText }, orderBy: { createdAt: "desc" }, take: 3,
        select: { id: true, rating: true, comment: true, createdAt: true, customer: { select: { name: true } } } }),
    ]);

    const ratings = dr._count._all + ph._count._all;
    const average = ratings ? ((dr._sum.rating || 0) + (ph._sum.rating || 0)) / ratings : 0;
    const stats = [
      patients >= MIN.patients && { key: "patients", value: patients.toLocaleString("en-US"), label: "Registered Patients" },
      doctors >= MIN.doctors && { key: "doctors", value: doctors.toLocaleString("en-US"), label: "Verified Doctors" },
      hospitals >= MIN.hospitals && { key: "hospitals", value: hospitals.toLocaleString("en-US"), label: "Hospitals & Clinics" },
      ratings >= MIN.ratings && { key: "rating", value: average.toFixed(1) + "/5", label: "User Rating" },
    ].filter(Boolean);
    const list = [
      ...drList.map((r) => ({ ...r, name: mask(r.patient?.name) })),
      ...phList.map((r) => ({ ...r, name: mask(r.customer?.name) })),
    ].sort((a, b) => +b.createdAt - +a.createdAt).slice(0, 3)
      .map(({ id, rating, comment, name }) => ({ id, rating, comment, name }));

    return NextResponse.json({
      stats: stats.length >= 3 ? stats : [],
      reviews: list.length >= MIN.reviews ? list : [],
      // shudhu development e ashol shongkha dekhabe
      ...(process.env.NODE_ENV !== "production" && { raw: { patients, doctors, hospitals, ratings, reviewsWithText: list.length } }),
    });
  } catch (error) {
    console.error("home-stats", error);
    return NextResponse.json({ stats: [], reviews: [] }, { status: 500 });
  }
}
`;

const stats = `"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Building2, Star, Stethoscope, Users } from "lucide-react";
import { useLanguage } from "@/i18n/LanguageProvider";

const icons: Record<string, typeof Star> = { patients: Users, doctors: Stethoscope, hospitals: Building2, rating: Star };

export default function HomeStats({ children }: { children: ReactNode }) {
  const { t } = useLanguage();
  const [stats, setStats] = useState<{ key: string; value: string; label: string }[]>([]);
  useEffect(() => {
    fetch("/api/home-stats").then((r) => (r.ok ? r.json() : null)).then((d) => setStats(d?.stats || [])).catch(() => {});
  }, []);
  if (!stats.length) return <>{children}</>;
  return (
    <div className="rounded-3xl bg-gradient-to-b from-sky-50 to-blue-50 p-3 shadow-xl shadow-blue-900/10 divide-y divide-blue-100">
      {stats.map(({ key, value, label }) => {
        const Icon = icons[key] || Star;
        return (
          <div key={key} className="flex items-center gap-4 p-3">
            <Icon size={32} className="text-blue-600 shrink-0" />
            <div><p className="text-2xl font-black text-blue-950">{value}</p><p className="text-xs text-slate-600">{t("w." + label, label)}</p></div>
          </div>
        );
      })}
    </div>
  );
}
`;

const reviews = `"use client";

import { useEffect, useState } from "react";
import { Star } from "lucide-react";
import { useLanguage } from "@/i18n/LanguageProvider";

type Review = { id: string; rating: number; comment: string; name: string };

export default function HomeReviews() {
  const { t } = useLanguage();
  const [reviews, setReviews] = useState<Review[]>([]);
  useEffect(() => {
    fetch("/api/home-stats").then((r) => (r.ok ? r.json() : null)).then((d) => setReviews(d?.reviews || [])).catch(() => {});
  }, []);
  if (!reviews.length) return null;
  return (
    <section className="bg-white pb-10">
      <div className="max-w-6xl mx-auto px-4">
        <h2 className="mb-4 text-2xl font-black text-blue-950">{t("w.What Our Users Say", "What Our Users Say")}</h2>
        <div className="grid md:grid-cols-3 gap-4">
          {reviews.map((r) => (
            <figure key={r.id} className="flex flex-col justify-between rounded-2xl bg-white p-5 border border-slate-100 shadow-lg shadow-blue-900/5">
              <blockquote className="text-sm text-slate-700 line-clamp-4">{r.comment}</blockquote>
              <figcaption className="mt-4 flex items-center justify-between">
                <span className="text-sm font-bold text-blue-950">{r.name}</span>
                <span role="img" aria-label={r.rating + "/5"} className="flex">
                  {[1, 2, 3, 4, 5].map((n) => <Star key={n} size={16} className={n <= r.rating ? "fill-amber-400 text-amber-400" : "text-slate-300"} />)}
                </span>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}
`;

fs.mkdirSync("src/app/api/home-stats", { recursive: true });
fs.writeFileSync("src/app/api/home-stats/route.ts", api);
fs.writeFileSync("src/components/home/HomeStats.tsx", stats);
fs.writeFileSync("src/components/home/HomeReviews.tsx", reviews);
fs.writeFileSync(aboutFile, about);
fs.writeFileSync(pageFile, page);
console.log("Done");
