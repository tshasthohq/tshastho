import type { Metadata } from "next";
import { redirect } from "next/navigation";
import Link from "next/link";
import { cookies } from "next/headers";
import {
  DoctorSeoLanding, resolveLanding, landingTitle, landingDescription,
  MIN_INDEXABLE_DOCTORS,
} from "@/components/doctors/DoctorSeoLanding";
import { SITE_BASE, withPageQuery } from "@/lib/doctor-seo";

export const revalidate = 3600;

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const pageNo = (raw?: string) => Math.max(1, Math.floor(Number(raw)) || 1);
const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
// Every non-page param (utm_*, ref...) survives alias / out-of-range
// redirects and pagination links; only ?page= itself is rewritten.
const preservedQuery = (sp: Record<string, string | string[] | undefined>) => {
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(sp)) {
    if (k === "page" || v === undefined) continue;
    for (const one of Array.isArray(v) ? v : [v]) params.append(k, one);
  }
  return params.toString();
};

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { slug } = await params;
  const page = pageNo(first((await searchParams).page));
  const hit = await resolveLanding("specialty", slug, page);
  if (!hit) return { title: { absolute: "Doctors | Tshastho" }, robots: { index: false, follow: true } };
  const langCookie = (await cookies()).get("tshastho_lang")?.value;
  const bnTitle = langCookie === "bn" ? true : langCookie ? false : undefined;
  const baseTitle = landingTitle("specialty", hit.value, bnTitle);
  const title = page > 1 ? `${baseTitle} — ${bnTitle === false ? `Page ${page}` : `পৃষ্ঠা ${String(page).replace(/[0-9]/g, (d) => "০১২৩৪৫৬৭৮৯"[Number(d)])}`}` : baseTitle;
  const description = landingDescription("specialty", hit.value, hit.total, bnTitle);
  // Canonical keeps ?page= but never tracking params.
  const url = `${SITE_BASE}${withPageQuery(`/doctors/specialty/${hit.slug}`, undefined, page)}`;
  // Junk terms and thin pages are always noindex, whatever the count.
  const indexable = !hit.junk && hit.total >= MIN_INDEXABLE_DOCTORS;
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: url },
    robots: indexable ? { index: true, follow: true } : { index: false, follow: true },
    openGraph: { title, description, url, type: "website", siteName: "Tshastho", locale: "bn_BD", images: ["/og-image.png"] },
    twitter: { card: "summary_large_image", title, description, images: ["/og-image.png"] },
  };
}

export default async function Page({ params, searchParams }: Props) {
  const { slug } = await params;
  const sp = await searchParams;
  const rawPage = first(sp.page);
  const page = pageNo(rawPage);
  const query = preservedQuery(sp);
  const hit = await resolveLanding("specialty", slug, page);
  if (!hit) {
    // Unknown/empty specialty -> clear CTA back to the directory
    // instead of a bare 404. Locale: bn vs en fallback.
    const bn = (await cookies()).get("tshastho_lang")?.value === "bn";
    return (
      <main className="mx-auto w-full max-w-3xl px-4 pt-10 pb-36 [color-scheme:light] dark:[color-scheme:dark]">
        <div className="rounded-3xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-8 text-center shadow-sm">
          <h1 className="text-2xl font-extrabold break-words text-slate-900 dark:text-slate-50">
            {bn ? "এই বিশেষজ্ঞতার ডাক্তার পাওয়া যায়নি" : "No doctors found for this specialty"}
          </h1>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-slate-600 dark:text-slate-300">
            {bn
              ? "আপনি যে বিশেষজ্ঞতার পৃষ্ঠা খুঁজছেন সেটি নেই, অথবা এই বিভাগে এখনো কোনো ডাক্তার তালিকাভুক্ত নেই। সব বিশেষজ্ঞতার তালিকা থেকে বেছে নিন, অথবা সব ডাক্তার দেখুন।"
              : "The specialty page you are looking for does not exist, or no doctors are listed in this specialty yet. Pick from the full specialty list, or browse all doctors."}
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Link href="/doctors" className="inline-flex h-11 items-center rounded-full bg-teal-700 px-6 font-bold text-white shadow-sm transition hover:bg-teal-800">
              {bn ? "সব ডাক্তার দেখুন" : "See all doctors"}
            </Link>
            <Link href="/doctors/specialty" className="inline-flex h-11 items-center rounded-full border border-teal-200 dark:border-teal-800 bg-white dark:bg-slate-900 px-6 font-bold text-teal-700 dark:text-teal-300 shadow-sm transition hover:border-teal-400">
              {bn ? "সব বিশেষজ্ঞতা দেখুন" : "See all specialties"}
            </Link>
          </div>
        </div>
      </main>
    );
  }
  const canonicalPath = `/doctors/specialty/${hit.slug}`;
  // Alias slug (medicine-specialist, chittagong...) -> one canonical URL,
  // pagination and tracking query preserved.
  if (slug.toLowerCase() !== hit.slug) {
    redirect(withPageQuery(canonicalPath, query, page));
  }
  if (page > hit.pages) redirect(withPageQuery(canonicalPath, query, hit.pages));
  // ?page=1 / ?page=02 / ?page=abc are duplicates of the bare URL.
  if (rawPage !== undefined && rawPage !== String(page)) {
    redirect(withPageQuery(canonicalPath, query, page));
  }
  return (
    <div className="bg-white pb-36 dark:bg-slate-100">
    <DoctorSeoLanding
      kind="specialty" value={hit.value} slug={hit.slug}
      doctors={hit.doctors} total={hit.total} page={hit.page} pages={hit.pages} query={query}
    />
    </div>
  );
}
