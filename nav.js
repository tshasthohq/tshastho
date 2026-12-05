 const fs = require("fs");
const d = "src/components/home/";
let n = fs.readFileSync(d + "HomeNav.tsx", "utf8");
let f = fs.readFileSync(d + "HomeFooter.tsx", "utf8");
if (n.includes("function Drop")) { console.log("Age-i jog kora hoyeche"); process.exit(0); }
function rep(s, find, to) {
  if (!s.includes(find)) { console.log("Paini:", find, "\nKono file bodlano hoyni"); process.exit(1); }
  return s.replace(find, () => to);
}
const about = '<Link href="/about" className={link}>{t("w.About", "About")}</Link>';
const contact = '<Link href="/contact" className={link}>{t("w.Contact", "Contact")}</Link>';
n = rep(n, about, '<Drop label="About" items={[["About Us", "/about"], ["Contact", "/contact"]]} />');
n = rep(n, contact, '<Drop label="Resources" items={[["Privacy Policy", "/privacy"], ["Terms of Service", "/terms"]]} />\n          ' + contact);
n = rep(n, "gap-4 lg:gap-8 text-sm", "gap-3 lg:gap-8 text-[13px] lg:text-sm");
n = rep(n, '{t("nav.signup")}', '{t("w.Register", "Register")}');
n = rep(n, "<Search size={20} /></Link>", '<Search size={20} /></Link>\n          <span aria-hidden="true" className="hidden lg:block w-px h-6 bg-slate-200" />');
n = rep(n, "export default function HomeNav", `function Drop({ label, items }: { label: string; items: string[][] }) {
  const { t } = useLanguage();
  return (
    <div className="relative group">
      <button type="button" className="flex items-center gap-1 py-2 hover:text-blue-600">{t("w." + label, label)} <ChevronDown size={14} /></button>
      <div className="invisible opacity-0 group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100 transition absolute left-0 top-full w-48 p-2 rounded-2xl bg-white shadow-xl">
        {items.map(([name, href]) => (
          <Link key={href} href={href} className="block px-3 py-2 rounded-lg hover:bg-blue-50">{t("w." + name, name)}</Link>
        ))}
      </div>
    </div>
  );
}

export default function HomeNav`);
f = rep(f, '["Home", "/"], ', '["Home", "/"], ["Services", "/#services"], ');
f = rep(f, '{t("foot.tag")}', '{t("w.foot.tag2", "Integrated HealthTech Platform for a Healthier Bangladesh.")}');
fs.writeFileSync(d + "HomeNav.tsx", n);
fs.writeFileSync(d + "HomeFooter.tsx", f);
console.log("Done");
