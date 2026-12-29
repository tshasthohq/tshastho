import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import { landingGroups } from "@/components/doctors/DoctorSeoLanding";
import { SITE_BASE, specialtyLabel } from "@/lib/doctor-seo";

const title = "বিশেষজ্ঞতা অনুযায়ী ডাক্তার | Doctors by Specialty in Bangladesh | Tshastho";
const description = "Tshastho-তে বিশেষজ্ঞতা অনুযায়ী ডাক্তার খুঁজুন — প্রোফাইল, ফি ও চেম্বার দেখে অনলাইনে অ্যাপয়েন্টমেন্ট বুক করুন। Find doctors across Bangladesh and book video or in-person appointments on Tshastho.";
const url = `${SITE_BASE}/doctors/specialty`;

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  alternates: { canonical: url },
  robots: { index: true, follow: true },
  openGraph: { title, description, url, type: "website", siteName: "Tshastho", locale: "bn_BD", images: ["/og-image.png"] },
  twitter: { card: "summary_large_image", title, description, images: ["/og-image.png"] },
};

// Specialty hub with exact counts from landingGroups() (same source as
// the specialty pages). Locale follows the site toggle cookie:
// bn -> Bangla, everything else -> English (site fallback rule).
export default async function Page() {
  const locale = (await cookies()).get("tshastho_lang")?.value;
  const bn = locale === "bn";
  const num = (v: number) => (bn ? String(v).replace(/[0-9]/g, (d) => "০১২৩৪৫৬৭৮৯"[Number(d)]) : String(v));
  const groups = (await landingGroups("specialty")).filter((g) => !g.junk);

  return (
    <main className="mx-auto w-full max-w-6xl px-4 pt-8 pb-36 [color-scheme:light] dark:[color-scheme:dark]">
      <nav aria-label="Breadcrumb" className="mb-4 text-sm text-slate-500 dark:text-slate-400">
        <Link href="/doctors" className="font-semibold text-teal-700 dark:text-teal-300 hover:underline">{bn ? "ডাক্তার" : "Doctors"}</Link>
        {" › "}
        <span>{bn ? "বিশেষজ্ঞতা" : "Specialties"}</span>
      </nav>
      <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-50 md:text-3xl">
        {bn ? "বিশেষজ্ঞতা অনুযায়ী ডাক্তার" : "Doctors by Specialty"}
      </h1>
      <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600 dark:text-slate-300">
        {bn
          ? "বিশেষজ্ঞতা বেছে ডাক্তারের প্রোফাইল দেখুন। ফি ও অনলাইন বুকিং শুধু KYC-যাচাইকৃত ডাক্তারের ক্ষেত্রে চালু; বাকি প্রোফাইল তথ্যের জন্য তালিকাভুক্ত।"
          : "Pick a specialty to see doctor profiles. Fees and online booking are open only for KYC-verified doctors; other profiles are listed for information."}
      </p>
      {groups.length === 0 ? (
        <div className="mt-6 rounded-3xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-8 text-center">
          <p className="text-slate-600 dark:text-slate-300">{bn ? "এখনো কোনো তালিকা নেই।" : "No specialties are listed yet."}</p>
          <Link href="/doctors" className="mt-4 inline-flex h-11 items-center rounded-full bg-teal-700 px-6 font-bold text-white shadow-sm transition hover:bg-teal-800">
            {bn ? "সব ডাক্তার দেখুন" : "See all doctors"}
          </Link>
        </div>
      ) : (
        <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {groups.map((g) => (
            <li key={g.slug} className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 shadow-sm">
              <Link href={`/doctors/specialty/${g.slug}`} className="font-bold break-words text-slate-900 dark:text-slate-50 hover:text-teal-700 dark:hover:text-teal-300">
                {specialtyLabel(g.value, bn)}
              </Link>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                {bn ? `${num(g.count)} জন ডাক্তার` : `${num(g.count)} ${g.count === 1 ? "doctor" : "doctors"}`}
              </p>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-8 flex flex-wrap gap-x-4 gap-y-2 text-sm">
        <Link href="/doctors" className="font-semibold text-teal-700 dark:text-teal-300 hover:underline">{bn ? "সব ডাক্তার" : "All doctors"}</Link>
        <Link href="/doctors/district" className="font-semibold text-teal-700 dark:text-teal-300 hover:underline">{bn ? "জেলা অনুযায়ী ডাক্তার" : "Doctors by district"}</Link>
      </p>
    </main>
  );
}
