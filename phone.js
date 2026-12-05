const fs = require("fs");
const d = "src/components/home/";
let a = fs.readFileSync(d + "HomeAbout.tsx", "utf8");
let h = fs.readFileSync(d + "HomeHero.tsx", "utf8");
let f = fs.readFileSync(d + "HomeFooter.tsx", "utf8");
const i = a.indexOf('<div className="absolute -left-4 bottom-0 w-20');
const j = a.indexOf('<span className="absolute -right-3 top-8');
const play = '<CirclePlay size={24} className="fill-blue-600 text-white" />';
if (i < 0 || j < i || !h.includes(play)) { console.log("Paini, kono file bodlano hoyni"); process.exit(1); }
const phone = `<div className="absolute -left-14 -bottom-2 w-28 h-56 -rotate-6 rounded-3xl bg-slate-900 p-1 shadow-2xl">
            <div className="h-full overflow-hidden rounded-[1.25rem] bg-white">
              <div className="bg-gradient-to-br from-blue-600 to-emerald-500 px-2 pt-1.5 pb-2">
                <div className="mx-auto w-9 h-2 rounded-full bg-slate-900" />
                <div className="mt-2 rounded-lg bg-white p-1"><img src="/logo.png" alt="" className="h-5 w-full object-contain" /></div>
              </div>
              <div className="p-2 space-y-2">
                <div className="h-4 rounded-full bg-slate-100" />
                <div className="grid grid-cols-3 gap-1.5">
                  {[[Stethoscope, "bg-blue-600"], [Building2, "bg-emerald-500"], [Pill, "bg-green-600"], [Droplets, "bg-red-500"], [HeartPulse, "bg-teal-500"], [ShieldPlus, "bg-indigo-500"]].map(([Icon, color]: any, n) => (
                    <span key={n} className={\`h-7 rounded-lg text-white flex items-center justify-center \${color}\`}><Icon size={14} /></span>
                  ))}
                </div>
                <div className="h-9 rounded-lg bg-sky-50" />
                <div className="h-5 rounded-full bg-blue-600" />
              </div>
            </div>
          </div>
          `;
a = (a.slice(0, i) + phone + a.slice(j)).replace('className="relative mx-3"', 'className="relative ml-14 mr-3"');
h = h.replace(play, '<span className="w-7 h-7 rounded-full bg-blue-600 text-white flex items-center justify-center"><Play size={13} className="fill-white" /></span>')
  .replace("import { CirclePlay } from", "import { Play } from");
f = f.replace('className="flex items-center gap-2 break-all"', 'className="flex items-center gap-1.5 text-xs break-all"');
fs.writeFileSync(d + "HomeAbout.tsx", a);
fs.writeFileSync(d + "HomeHero.tsx", h);
fs.writeFileSync(d + "HomeFooter.tsx", f);
console.log("Done");
