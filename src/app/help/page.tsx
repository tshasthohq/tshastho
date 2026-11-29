import Link from "next/link";
import PublicHeader from "@/components/PublicHeader";
import HomeFooter from "@/components/home/HomeFooter";

export const metadata = { title: "Help Center | Tshastho" };

const topics = [
  ["Common questions", "Read the FAQ", "/faq"],
  ["Find a doctor", "Search by name or specialty", "/doctors"],
  ["Blood Bank", "Find blood donors and banks", "/blood-bank"],
  ["Reset password", "Get back into your account", "/forgot-password"],
  ["Contact us", "Send us your question", "/contact"],
  ["Privacy", "How your information is handled", "/privacy"],
];

export default function Page() {
  return (
    <div className="min-h-screen flex flex-col bg-sky-50">
      <PublicHeader />
      <main className="flex-1 w-full max-w-4xl mx-auto px-4 py-10">
        <h1 className="text-3xl font-black text-blue-950">Help Center</h1>
        <p className="mt-2 text-slate-600">Choose what you need help with.</p>
        <div className="mt-8">
          <div className="grid sm:grid-cols-2 gap-4">
            {topics.map(([title, text, href]) => (
              <Link key={href} href={href} className="rounded-2xl bg-white p-5 shadow-sm hover:shadow-lg transition">
                <span className="block font-bold text-blue-950">{title}</span>
                <span className="mt-1 block text-sm text-slate-600">{text}</span>
              </Link>
            ))}
          </div>
          <div className="mt-8 rounded-2xl bg-blue-950 p-6 text-white">
            <p className="font-bold">Hotline: <a href="tel:01737326555" className="underline">01737326555</a></p>
            <p className="mt-2 text-sm text-blue-100">In a medical emergency, call 999.</p>
          </div>
        </div>
      </main>
      <HomeFooter hotline="01737326555" />
    </div>
  );
}
