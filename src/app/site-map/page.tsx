import Link from "next/link";
import PublicHeader from "@/components/PublicHeader";
import HomeFooter from "@/components/home/HomeFooter";

export const metadata = { title: "Sitemap | Tshastho" };

const groups: [string, string[][]][] = [
  ["Services", [["Doctors", "/doctors"], ["Hospitals", "/hospitals"], ["Medicines", "/medicines"], ["Diagnostics", "/diagnostics"], ["Blood Bank", "/blood-bank"], ["Telemedicine", "/telemedicine"], ["Ambulance", "/ambulance"], ["Home Care", "/home-care"], ["Vaccination", "/vaccination"], ["International", "/international"], ["Packages", "/packages"], ["Equipment", "/equipment"], ["Insurance", "/insurance"]]],
  ["Support", [["Help Center", "/help"], ["FAQ", "/faq"], ["Contact", "/contact"], ["Privacy Policy", "/privacy"], ["Terms of Service", "/terms"]]],
  ["Account", [["Home", "/"], ["About", "/about"], ["Log in", "/login"], ["Register", "/register"]]],
];

export default function Page() {
  return (
    <div className="min-h-screen flex flex-col bg-sky-50">
      <PublicHeader />
      <main className="flex-1 w-full max-w-4xl mx-auto px-4 py-10">
        <h1 className="text-3xl font-black text-blue-950">Sitemap</h1>
        <p className="mt-2 text-slate-600">All main pages in one place.</p>
        <div className="mt-8">
          <div className="grid sm:grid-cols-3 gap-4">
            {groups.map(([title, links]) => (
              <div key={title} className="rounded-2xl bg-white p-5 shadow-sm">
                <h2 className="mb-3 font-bold text-blue-950">{title}</h2>
                <ul className="space-y-2 text-sm">
                  {links.map(([name, href]) => (<li key={href}><Link href={href} className="text-blue-600 hover:underline">{name}</Link></li>))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </main>
      <HomeFooter hotline="01737326555" />
    </div>
  );
}
