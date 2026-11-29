import Link from "next/link";
import PublicHeader from "@/components/PublicHeader";
import HomeFooter from "@/components/home/HomeFooter";

export const metadata = { title: "FAQ | Tshastho" };

const faqs = [
  ["What is Tshastho?", "Tshastho is a healthcare platform for finding doctors, hospitals, pharmacies, blood donors and other health services in Bangladesh."],
  ["How do I find a doctor?", "Type a doctor name or specialty in the search box on the home page, choose a location if you like, and press Search."],
  ["Can I book every listed doctor online?", "No. Some doctors are listed in the directory only. Open a doctor's profile to see which options are available."],
  ["What does Soon mean?", "That service is not available yet."],
  ["I forgot my password. What should I do?", "Use the password reset page and follow the instructions."],
  ["Can I use Tshastho in a medical emergency?", "Do not wait for an online booking in an emergency. Call 999 or go to the nearest hospital."],
];

export default function Page() {
  return (
    <div className="min-h-screen flex flex-col bg-sky-50">
      <PublicHeader />
      <main className="flex-1 w-full max-w-4xl mx-auto px-4 py-10">
        <h1 className="text-3xl font-black text-blue-950">FAQ</h1>
        <p className="mt-2 text-slate-600">Answers to common questions.</p>
        <div className="mt-8">
          <div className="space-y-3">
            {faqs.map(([q, a]) => (
              <details key={q} className="rounded-2xl bg-white p-5 shadow-sm">
                <summary className="cursor-pointer font-bold text-blue-950">{q}</summary>
                <p className="mt-3 text-sm text-slate-600">{a}</p>
              </details>
            ))}
          </div>
          <p className="mt-8 text-sm text-slate-600">Still need help? Visit the <Link href="/help" className="font-bold text-blue-600">Help Center</Link>.</p>
        </div>
      </main>
      <HomeFooter hotline="01737326555" />
    </div>
  );
}
