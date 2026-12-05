const fs = require("fs");
const nf = "src/components/home/HomeNav.tsx";
const ff = "src/components/home/HomeFooter.tsx";
let n = fs.readFileSync(nf, "utf8");
let f = fs.readFileSync(ff, "utf8");

function page(title, intro, body, extra = "") {
  return `import Link from "next/link";
import PublicHeader from "@/components/PublicHeader";
import HomeFooter from "@/components/home/HomeFooter";

export const metadata = { title: "${title} | Tshastho" };
${extra}
export default function Page() {
  return (
    <div className="min-h-screen flex flex-col bg-sky-50">
      <PublicHeader />
      <main className="flex-1 w-full max-w-4xl mx-auto px-4 py-10">
        <h1 className="text-3xl font-black text-blue-950">${title}</h1>
        <p className="mt-2 text-slate-600">${intro}</p>
        <div className="mt-8">
${body}
        </div>
      </main>
      <HomeFooter hotline="01737326555" />
    </div>
  );
}
`;
}

const faq = page("FAQ", "Answers to common questions.",
`          <div className="space-y-3">
            {faqs.map(([q, a]) => (
              <details key={q} className="rounded-2xl bg-white p-5 shadow-sm">
                <summary className="cursor-pointer font-bold text-blue-950">{q}</summary>
                <p className="mt-3 text-sm text-slate-600">{a}</p>
              </details>
            ))}
          </div>
          <p className="mt-8 text-sm text-slate-600">Still need help? Visit the <Link href="/help" className="font-bold text-blue-600">Help Center</Link>.</p>`,
`
const faqs = [
  ["What is Tshastho?", "Tshastho is a healthcare platform for finding doctors, hospitals, pharmacies, blood donors and other health services in Bangladesh."],
  ["How do I find a doctor?", "Type a doctor name or specialty in the search box on the home page, choose a location if you like, and press Search."],
  ["Can I book every listed doctor online?", "No. Some doctors are listed in the directory only. Open a doctor's profile to see which options are available."],
  ["What does Soon mean?", "That service is not available yet."],
  ["I forgot my password. What should I do?", "Use the password reset page and follow the instructions."],
  ["Can I use Tshastho in a medical emergency?", "Do not wait for an online booking in an emergency. Call 999 or go to the nearest hospital."],
];
`);

const help = page("Help Center", "Choose what you need help with.",
`          <div className="grid sm:grid-cols-2 gap-4">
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
          </div>`,
`
const topics = [
  ["Common questions", "Read the FAQ", "/faq"],
  ["Find a doctor", "Search by name or specialty", "/doctors"],
  ["Blood Bank", "Find blood donors and banks", "/blood-bank"],
  ["Reset password", "Get back into your account", "/forgot-password"],
  ["Contact us", "Send us your question", "/contact"],
  ["Privacy", "How your information is handled", "/privacy"],
];
`);

const map = page("Sitemap", "All main pages in one place.",
`          <div className="grid sm:grid-cols-3 gap-4">
            {groups.map(([title, links]) => (
              <div key={title} className="rounded-2xl bg-white p-5 shadow-sm">
                <h2 className="mb-3 font-bold text-blue-950">{title}</h2>
                <ul className="space-y-2 text-sm">
                  {links.map(([name, href]) => (<li key={href}><Link href={href} className="text-blue-600 hover:underline">{name}</Link></li>))}
                </ul>
              </div>
            ))}
          </div>`,
`
const groups: [string, string[][]][] = [
  ["Services", [["Doctors", "/doctors"], ["Hospitals", "/hospitals"], ["Medicines", "/medicines"], ["Diagnostics", "/diagnostics"], ["Blood Bank", "/blood-bank"], ["Telemedicine", "/telemedicine"], ["Ambulance", "/ambulance"], ["Home Care", "/home-care"], ["Vaccination", "/vaccination"], ["International", "/international"], ["Packages", "/packages"], ["Equipment", "/equipment"], ["Insurance", "/insurance"]]],
  ["Support", [["Help Center", "/help"], ["FAQ", "/faq"], ["Contact", "/contact"], ["Privacy Policy", "/privacy"], ["Terms of Service", "/terms"]]],
  ["Account", [["Home", "/"], ["About", "/about"], ["Log in", "/login"], ["Register", "/register"]]],
];
`);

const privacy = '["Privacy Policy", "/privacy"]';
const terms = '["Terms of Service", "/terms"]';
if (!f.includes('"/faq"')) {
  if (!f.includes(privacy) || !f.includes(terms) || !n.includes("items={[" + privacy)) {
    console.log("Paini, kono file bodlano hoyni"); process.exit(1);
  }
  f = f.replace(privacy, '["Help Center", "/help"], ["FAQ", "/faq"], ' + privacy).replace(terms, terms + ', ["Sitemap", "/site-map"]');
  n = n.replace("items={[" + privacy, 'items={[["Help Center", "/help"], ["FAQ", "/faq"], ["Sitemap", "/site-map"], ' + privacy);
  fs.writeFileSync(ff, f);
  fs.writeFileSync(nf, n);
}
for (const [dir, code] of [["faq", faq], ["help", help], ["site-map", map]]) {
  const file = `src/app/${dir}/page.tsx`;
  if (fs.existsSync(file)) { console.log("Age theke ache, rekhe dilam:", file); continue; }
  fs.mkdirSync(`src/app/${dir}`, { recursive: true });
  fs.writeFileSync(file, code);
  console.log("Done:", file);
}
