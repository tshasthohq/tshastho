import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import { landingGroups } from "@/components/doctors/DoctorSeoLanding";
import { SITE_BASE } from "@/lib/doctor-seo";
import { DIVISIONS, DISTRICTS, districtsOfDivision } from "@/lib/doctor-location";

const title = "জেলা অনুযায়ী ডাক্তার | Doctors by District in Bangladesh | Tshastho";
const description = "Tshastho-তে জেলা অনুযায়ী ডাক্তার খুঁজুন — প্রোফাইল, ফি ও চেম্বার দেখে অনলাইনে অ্যাপয়েন্টমেন্ট বুক করুন। Find doctors across Bangladesh and book video or in-person appointments on Tshastho.";
const url = `${SITE_BASE}/doctors/district`;

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  alternates: { canonical: url },
  robots: { index: true, follow: true },
  openGraph: { title, description, url, type: "website", siteName: "Tshastho", locale: "bn_BD", images: ["/og-image.png"] },
  twitter: { card: "summary_large_image", title, description, images: ["/og-image.png"] },
};

// All 8 divisions / 64 districts, grouped. Doctor counts come from the
// same exact landingGroups() the district pages use (slug match, with
// an English-name fallback for alias slugs); districts with no listed
// doctor yet still link to their (empty-state) district page and to
// the near-ordered directory. Locale follows the site toggle cookie:
// bn -> Bangla, everything else -> English (site fallback rule).
export default async function Page() {
  const locale = (await cookies()).get("tshastho_lang")?.value;
  const bn = locale === "bn";
  const num = (v: number) => (bn ? String(v).replace(/[0-9]/g, (d) => "০১২৩৪৫৬৭৮৯"[Number(d)]) : String(v));
  const groups = (await landingGroups("district")).filter((g) => !g.junk);
  const countBySlug = new Map<string, number>();
  for (const g of groups) {
    const dist = DISTRICTS.find((d) => d.slug === g.slug)
      || DISTRICTS.find((d) => d.en.toLowerCase() === g.value.trim().toLowerCase());
    if (dist) countBySlug.set(dist.slug, (countBySlug.get(dist.slug) || 0) + g.count);
  }
  const listedDistricts = DISTRICTS.filter((d) => (countBySlug.get(d.slug) || 0) > 0).length;

  return (
    <main className="mx-auto w-full max-w-6xl px-4 pt-8 pb-36 [color-scheme:light] dark:[color-scheme:dark]">
      <nav aria-label="Breadcrumb" className="mb-4 text-sm text-slate-500 dark:text-slate-400">
        <Link href="/doctors" className="font-semibold text-teal-700 dark:text-teal-300 hover:underline">{bn ? "ডাক্তার" : "Doctors"}</Link>
        {" › "}
        <span>{bn ? "জেলা" : "Districts"}</span>
      </nav>
      <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-50 md:text-3xl">
        {bn ? "জেলা অনুযায়ী ডাক্তার" : "Doctors by District"}
      </h1>
      <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600 dark:text-slate-300">
        {bn
          ? "বাংলাদেশের ৮টি বিভাগের ৬৪টি জেলার সবকটি এখানে আছে। নিজের জেলা বেছে ডাক্তারের প্রোফাইল দেখুন; ফি ও অনলাইন বুকিং শুধু KYC-যাচাইকৃত ডাক্তারের ক্ষেত্রে চালু, বাকি প্রোফাইল তথ্যের জন্য তালিকাভুক্ত।"
          : "All 64 districts across Bangladesh's 8 divisions are listed here. Pick your district to see doctor profiles; fees and online booking are open only for KYC-verified doctors, other profiles are listed for information."}
      </p>
      <p className="mt-1 text-sm font-semibold text-slate-700 dark:text-slate-200">
        {bn
          ? `এখন পর্যন্ত ${num(listedDistricts)}টি জেলায় ডাক্তার তালিকাভুক্ত আছেন।`
          : `Doctors are currently listed in ${num(listedDistricts)} districts.`}
      </p>

      {DIVISIONS.map((div) => {
        const districts = districtsOfDivision(div.slug);
        const divTotal = districts.reduce((sum, d) => sum + (countBySlug.get(d.slug) || 0), 0);
        return (
          <section key={div.slug} aria-label={bn ? `${div.bn} বিভাগ` : `${div.en} Division`} className="mt-8">
            <h2 className="flex flex-wrap items-center gap-2 text-xl font-extrabold text-slate-900 dark:text-slate-50">
              {bn ? `${div.bn} বিভাগ` : `${div.en} Division`}
              <span className="rounded-full border border-teal-100 dark:border-teal-900 bg-teal-50 dark:bg-teal-950/60 px-2.5 py-0.5 text-xs font-bold text-teal-700 dark:text-teal-300">
                {bn ? `${num(districts.length)} জেলা` : `${num(districts.length)} districts`}
                {divTotal > 0 ? (bn ? ` · ${num(divTotal)} জন ডাক্তার` : ` · ${num(divTotal)} doctors`) : ""}
              </span>
            </h2>
            <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {districts.map((d) => {
                const count = countBySlug.get(d.slug) || 0;
                return (
                  <li key={d.slug} className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 shadow-sm">
                    <Link href={`/doctors/district/${d.slug}`} className="font-bold break-words text-slate-900 dark:text-slate-50 hover:text-teal-700 dark:hover:text-teal-300">
                      {bn ? d.bn : d.en}
                    </Link>
                    <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                      {count > 0
                        ? (bn ? `${num(count)} জন ডাক্তার` : `${num(count)} ${count === 1 ? "doctor" : "doctors"}`)
                        : (bn ? "এখনো ডাক্তার তালিকাভুক্ত নেই" : "No doctors listed yet")}
                    </p>
                    <Link href={`/doctors?near=${d.slug}`} className="mt-2 inline-block text-sm font-bold text-teal-700 dark:text-teal-300 hover:underline">
                      {bn ? "আমার এলাকা হিসেবে ডাক্তার দেখুন →" : "See doctors near this district →"}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}

      <p className="mt-8 flex flex-wrap gap-x-4 gap-y-2 text-sm">
        <Link href="/doctors" className="font-semibold text-teal-700 dark:text-teal-300 hover:underline">{bn ? "সব ডাক্তার" : "All doctors"}</Link>
        <Link href="/doctors/specialty" className="font-semibold text-teal-700 dark:text-teal-300 hover:underline">{bn ? "বিশেষজ্ঞতা অনুযায়ী ডাক্তার" : "Doctors by specialty"}</Link>
      </p>
    </main>
  );
}
