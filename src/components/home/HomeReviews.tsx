"use client";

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
