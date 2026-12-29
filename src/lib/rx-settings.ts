export type RxLang = "bn" | "en";
export type RxDensity = "auto" | "normal" | "dense";
export interface RxSettings {
  lang: RxLang; patientLang: RxLang; header: boolean; footer: boolean; onlyMedTest: boolean; topGapMm: number; bottomGapMm: number;
  diseasesBn: string; diseasesEn: string; emotionBn: string; emotionEn: string;
  warningBn: string; warningEn: string; adviceBn: string; adviceEn: string; caseHistory: string;
  showBranding: boolean; showTee: boolean; showQr: boolean; showSignature: boolean; showChamber: boolean;
  showVerified: boolean; showGreeting: boolean; showWarning: boolean; showFollowUp: boolean; showAdvice: boolean;
  density: RxDensity; paper: "A4";
}
export const RX_DEFAULTS: RxSettings = {
  lang: "bn", patientLang: "bn", header: true, footer: true, onlyMedTest: false, topGapMm: 0, bottomGapMm: 0,
  adviceBn: "প্রচুর পানি পান করুন, পর্যাপ্ত বিশ্রাম নিন।\nওষুধ মাঝপথে বন্ধ করবেন না।",
  adviceEn: "Drink plenty of water and take enough rest.\nDo not stop the medicine midway.",
  showBranding: true, showTee: true, showQr: true, showSignature: true, showChamber: true,
  showVerified: true, showGreeting: false, showWarning: true, showFollowUp: true, showAdvice: true,
  density: "auto", paper: "A4",
  diseasesBn: "", diseasesEn: "",
  emotionBn: "আপনার সুস্থতাই আমাদের যত্ন — নিয়মিত ওষুধ খান, মন শক্ত রাখুন, ইনশাআল্লাহ সুস্থ হয়ে উঠবেন।",
  emotionEn: "Your recovery is our care — take your medicines regularly, stay strong, and InshaAllah you will get well.",
  warningBn: "বুকে ব্যথা, শ্বাসকষ্ট বা অজ্ঞান হলে দেরি না করে হাসপাতালে যান / 999-এ কল করুন।",
  warningEn: "Chest pain, breathing difficulty or fainting: go to hospital immediately / call 999.",
  caseHistory: "",
};
export function parseRxSettings(raw: any): RxSettings {
  const s = { ...RX_DEFAULTS, ...(raw && typeof raw === "object" ? raw : {}) };
  s.lang = s.lang === "en" ? "en" : "bn";
  s.patientLang = s.patientLang === "en" ? "en" : (s.patientLang === "bn" ? "bn" : s.lang);
  for (const k of ["showBranding","showTee","showQr","showSignature","showChamber","showVerified","showGreeting","showWarning","showFollowUp","showAdvice"] as const) (s as any)[k] = (s as any)[k] !== false;
  s.density = ["normal","dense"].includes(s.density) ? s.density : "auto"; s.paper = "A4";
  s.header = s.header !== false; s.footer = s.footer !== false; s.onlyMedTest = s.onlyMedTest === true;
  if (s.onlyMedTest) { s.header = false; s.footer = false; }
  s.topGapMm = Math.min(80, Math.max(0, Number(s.topGapMm) || 0));
  s.bottomGapMm = Math.min(80, Math.max(0, Number(s.bottomGapMm) || 0));
  return s;
}
export const RX_LABELS = {
  bn: { patient:"রোগীর নাম", age:"বয়স", weight:"ওজন", date:"তারিখ", complaint:"সমস্যা", diagnosis:"রোগ নির্ণয় (সহজ ভাষায়)", tests:"পরীক্ষা (টেস্ট)", advice:"যত্ন ও পরামর্শ", follow:"পরবর্তী সাক্ষাৎ", bring:"আসার সময় সব রিপোর্ট সঙ্গে আনবেন", verified:"যাচাইকৃত ডাক্তার", genuine:"আসল প্রেসক্রিপশন", treats:"যেসব রোগের চিকিৎসা দেন", warning:"সতর্ক সংকেত", scan:"যাচাই করতে স্ক্যান করুন", sign:"ডাক্তারের স্বাক্ষর", greet:"আসসালামু আলাইকুম", chamber:"চেম্বার", morning:"সকাল", noon:"দুপুর", night:"রাত", days:"দিন", caseSaved:"কেস হিস্ট্রি (শুধু সেভ — প্রিন্টে আসবে না)" },
  en: { patient:"Patient", age:"Age", weight:"Weight", date:"Date", complaint:"Complaints", diagnosis:"Diagnosis (in simple words)", tests:"Investigations (Tests)", advice:"Care & Advice", follow:"Follow-up", bring:"Please bring all reports at the next visit", verified:"Verified Doctor", genuine:"Genuine Prescription", treats:"Treats", warning:"Warning signs", scan:"Scan to verify", sign:"Doctor's Signature", greet:"Assalamu Alaikum", chamber:"Chamber", morning:"Morning", noon:"Noon", night:"Night", days:"days", caseSaved:"Case History (saved only — never printed)" },
} as const;
const MEAL: Record<string,[string,string]> = {
  "30m Before":["খাওয়ার ৩০ মিনিট আগে","30 min before meal"], "1h Before":["খাওয়ার ১ ঘণ্টা আগে","1 hour before meal"],
  "After meal":["খাওয়ার পরে","After meal"], "Before meal":["খাওয়ার আগে","Before meal"],
  "Empty stomach":["খালি পেটে","Empty stomach"], "Bedtime":["রাতে ঘুমানোর আগে","At bedtime"], "Not applicable":["",""],
};
export function mealLabel(v: string|undefined, lang: RxLang){ if(!v) return ""; const m=MEAL[v]; return m?m[lang==="bn"?0:1]:v; }
export function freqLabel(f: string|undefined, lang: RxLang){
  const m=(f||"").match(/^([\d./]+)\+([\d./]+)\+([\d./]+)$/); if(!m) return f||"";
  const L=RX_LABELS[lang]; const parts=[[L.morning,m[1]],[L.noon,m[2]],[L.night,m[3]]].filter(([,n])=>parseFloat(String(n))>0);
  return parts.map(([t,n])=>`${t} ${lang==="bn"?String(n).replace(/\d/g,d=>"০১২৩৪৫৬৭৮৯"[Number(d)]):n}`).join(" · ");
}
export const ADVICE_TEMPLATES: {bn:string;en:string}[] = [
  {bn:"প্রচুর পানি পান করুন, পর্যাপ্ত বিশ্রাম নিন।",en:"Drink plenty of water and take enough rest."},
  {bn:"লবণ ও তেল-চর্বি কম খান, প্রতিদিন হাঁটুন।",en:"Reduce salt and oily food; walk daily."},
  {bn:"ওষুধ মাঝপথে বন্ধ করবেন না।",en:"Do not stop the medicine midway."},
];

// Doctor default settings: remembered on this device (case history is never stored as a default).
const RX_DEFAULTS_KEY = "tshastho_rx_defaults_v1";
export function loadDoctorRxDefaults(): RxSettings {
  try { const raw = localStorage.getItem(RX_DEFAULTS_KEY); if (raw) return parseRxSettings({ ...JSON.parse(raw), caseHistory: "" }); } catch {}
  return { ...RX_DEFAULTS };
}
export function saveDoctorRxDefaults(s: RxSettings) {
  try { const { caseHistory, ...rest } = s as any; localStorage.setItem(RX_DEFAULTS_KEY, JSON.stringify(rest)); } catch {}
}

// Known advice template lines translate exactly; doctor free-text is never auto-translated.
const normAdvice = (v: string) => v.trim().replace(/\s+/g, " ").replace(/[।.]$/, "");
export function localizeAdvice(text: string|undefined, lang: RxLang, pair?: { adviceBn?: string; adviceEn?: string }): string {
  if (!text) return "";
  // Strict language: a saved default-advice block always renders in the selected language.
  if (pair) {
    if (normAdvice(text) === normAdvice(pair.adviceEn || "") && pair.adviceBn) return lang === "bn" ? pair.adviceBn : text;
    if (normAdvice(text) === normAdvice(pair.adviceBn || "") && pair.adviceEn) return lang === "en" ? pair.adviceEn : text;
  }
  return text.split("\n").map(line => {
    const t = normAdvice(line);
    const hit = ADVICE_TEMPLATES.find(a => normAdvice(a.bn) === t || normAdvice(a.en) === t);
    return hit ? (lang === "bn" ? hit.bn : hit.en) : line;
  }).join("\n");
}
// Per-prescription detail settings (toolbar choices survive reload on this device).
export function loadRxDetailSettings(no?: string): Partial<RxSettings> | null {
  if (!no) return null;
  try { const raw = localStorage.getItem("tshastho_rx_detail_" + no); if (raw) return JSON.parse(raw); } catch {}
  return null;
}
export function saveRxDetailSettings(no: string|undefined, s: RxSettings) {
  if (!no) return;
  try { const { caseHistory, ...rest } = s as any; localStorage.setItem("tshastho_rx_detail_" + no, JSON.stringify(rest)); } catch {}
}

// Server-persisted doctor Rx Settings (User.permissions.rxSettings JSON — no db push).
// Saved settings snapshot into each new prescription, so print + patient online view match.
export async function fetchDoctorRxSettings(): Promise<RxSettings> {
  try {
    const r = await fetch("/api/doctor/rx-settings", { credentials: "include" });
    const d = await r.json().catch(() => ({}));
    if (r.ok && d.settings) { const s = parseRxSettings({ ...d.settings, caseHistory: "" }); saveDoctorRxDefaults(s); return s; }
  } catch {}
  return loadDoctorRxDefaults();
}
export async function saveDoctorRxSettings(s: RxSettings): Promise<boolean> {
  saveDoctorRxDefaults(s);
  try {
    const { caseHistory, ...rest } = s as any;
    const r = await fetch("/api/doctor/rx-settings", { method: "PUT", headers: { "Content-Type": "application/json" }, credentials: "include", body: JSON.stringify(rest) });
    return r.ok;
  } catch { return false; }
}

const bnNum=(v:string)=>v.replace(/\d/g,d=>"০১২৩৪৫৬৭৮৯"[Number(d)]);
export function durationLabel(v:string|undefined,lang:RxLang){ if(!v) return ""; const m=String(v).trim().match(/^(\d+(?:\.\d+)?)\s*(days?|weeks?|months?|দিন|সপ্তাহ|মাস)$/i); if(!m) return lang==="bn"?bnNum(String(v)):String(v); const unit=m[2].toLowerCase(); const en=unit.startsWith("week")||unit==="সপ্তাহ"?"weeks":unit.startsWith("month")||unit==="মাস"?"months":"days"; const bn=en==="weeks"?"সপ্তাহ":en==="months"?"মাস":"দিন"; return lang==="bn"?`${bnNum(m[1])} ${bn}`:`${m[1]} ${en}`; }
export function ageGenderLabel(v:string|undefined,lang:RxLang){ if(!v) return ""; let s=String(v); if(lang==="bn"){ s=s.replace(/\bmale\b/gi,"পুরুষ").replace(/\bfemale\b/gi,"মহিলা").replace(/\byears?\b/gi,"বছর").replace(/\bmonths?\b/gi,"মাস"); return bnNum(s);} return s.replace(/পুরুষ/g,"Male").replace(/মহিলা/g,"Female").replace(/[০-৯]/g,d=>String("০১২৩৪৫৬৭৮৯".indexOf(d))); }
export function followLabel(v:string|undefined,lang:RxLang){ if(!v) return ""; const s=String(v).trim(); const m=s.match(/^(?:after\s*)?(\d+)\s*(days?|weeks?|months?)(?:\s*পর)?$/i)||s.match(/^([০-৯]+)\s*(দিন|সপ্তাহ|মাস)\s*পর$/); if(m){ const n=m[1].replace(/[০-৯]/g,d=>String("০১২৩৪৫৬৭৮৯".indexOf(d))); const u=m[2].toLowerCase(); const en=u.startsWith("week")||u==="সপ্তাহ"?"weeks":u.startsWith("month")||u==="মাস"?"months":"days"; return lang==="bn"?`${bnNum(n)} ${en==="weeks"?"সপ্তাহ":en==="months"?"মাস":"দিন"} পর`:`After ${n} ${en}`;} return lang==="bn"?bnNum(s):s; }

// ---- v16: full-language display. Bangla mode renders every sheet value in
// Bangla script (known medical/place/title words translated; other names
// phonetically transliterated for display only — stored data never changes).
// English mode translates known Bangla values back. IDs/codes stay as-is.
const RX_PHRASES: [string,string][] = [
  ["Assistant Professor","সহকারী অধ্যাপক"],["Associate Professor","সহযোগী অধ্যাপক"],["Asst. Prof.","সহকারী অধ্যাপক"],["Assoc. Prof.","সহযোগী অধ্যাপক"],
  ["Medicine Specialist","মেডিসিন বিশেষজ্ঞ"],["General Physician","জেনারেল ফিজিশিয়ান"],["Cardiologist","হৃদরোগ বিশেষজ্ঞ"],["Neurologist","স্নায়ুরোগ বিশেষজ্ঞ"],
  ["Orthopedic Surgeon","অস্থিরোগ বিশেষজ্ঞ"],["Gynecologist","স্ত্রীরোগ বিশেষজ্ঞ"],["Pediatrician","শিশুরোগ বিশেষজ্ঞ"],["Dermatologist","চর্মরোগ বিশেষজ্ঞ"],
  ["Ophthalmologist","চক্ষুরোগ বিশেষজ্ঞ"],["ENT Specialist","নাক-কান-গলা বিশেষজ্ঞ"],["Dental Surgeon","দন্তরোগ বিশেষজ্ঞ"],["Urologist","মূত্ররোগ বিশেষজ্ঞ"],
  ["Nephrologist","কিডনি রোগ বিশেষজ্ঞ"],["Gastroenterologist","পরিপাকতন্ত্র বিশেষজ্ঞ"],["Endocrinologist","হরমোন বিশেষজ্ঞ"],["Pulmonologist","বক্ষব্যাধি বিশেষজ্ঞ"],
  ["Psychiatrist","মানসিক রোগ বিশেষজ্ঞ"],["Oncologist","ক্যান্সার বিশেষজ্ঞ"],["Radiologist","রেডিওলজি বিশেষজ্ঞ"],["Pathologist","প্যাথলজি বিশেষজ্ঞ"],
  ["Anesthesiologist","অ্যানেস্থেশিয়া বিশেষজ্ঞ"],["General Surgeon","সাধারণ সার্জন"],["Lipid Profile","লিপিড প্রোফাইল"],["Blood Sugar","রক্তে শর্করা"],
  ["Viral fever","ভাইরাল জ্বর"],["Example Patient","উদাহরণ রোগী"],["Medical College","মেডিকেল কলেজ"],["Diagnostic Centre","ডায়াগনস্টিক সেন্টার"],
  ["Diagnostic Center","ডায়াগনস্টিক সেন্টার"],["Connected Healthcare. Trusted Care.","সংযুক্ত স্বাস্থ্যসেবা। বিশ্বস্ত যত্ন।"],
];
const RX_WORDS: Record<string,string> = {
  prof:"অধ্যাপক",professor:"অধ্যাপক",dr:"ডা",doctor:"ডাক্তার",example:"উদাহরণ",patient:"রোগী",health:"স্বাস্থ্য",medicine:"মেডিসিন",
  specialist:"বিশেষজ্ঞ",hospital:"হাসপাতাল",college:"কলেজ",medical:"মেডিকেল",diagnostic:"ডায়াগনস্টিক",centre:"সেন্টার",center:"সেন্টার",
  clinic:"ক্লিনিক",chamber:"চেম্বার",rajshahi:"রাজশাহী",dhaka:"ঢাকা",chattogram:"চট্টগ্রাম",chittagong:"চট্টগ্রাম",khulna:"খুলনা",barishal:"বরিশাল",
  sylhet:"সিলেট",rangpur:"রংপুর",mymensingh:"ময়মনসিংহ",bogura:"বগুড়া",bogra:"বগুড়া",naogaon:"নওগাঁ",natore:"নাটোর",pabna:"পাবনা",
  sirajganj:"সিরাজগঞ্জ",joypurhat:"জয়পুরহাট",chapainawabganj:"চাঁপাইনবাবগঞ্জ",cumilla:"কুমিল্লা",comilla:"কুমিল্লা",narayanganj:"নারায়ণগঞ্জ",
  gazipur:"গাজীপুর",tangail:"টাঙ্গাইল",jessore:"যশোর",jashore:"যশোর",dinajpur:"দিনাজপুর",kushtia:"কুষ্টিয়া",faridpur:"ফরিদপুর",cox:"কক্স",
  fever:"জ্বর",weakness:"দুর্বলতা",headache:"মাথাব্যথা",cough:"কাশি",cold:"সর্দি",pain:"ব্যথা",vomiting:"বমি",diarrhea:"ডায়রিয়া",
  gastritis:"গ্যাস্ট্রিক",gastric:"গ্যাস্ট্রিক",diabetes:"ডায়াবেটিস",hypertension:"উচ্চ রক্তচাপ",pressure:"প্রেশার",thyroid:"থাইরয়েড",
  kidney:"কিডনি",liver:"লিভার",heart:"হৃদরোগ",asthma:"হাঁপানি",allergy:"অ্যালার্জি",infection:"সংক্রমণ",viral:"ভাইরাল",test:"টেস্ট",
  creatinine:"ক্রিয়েটিনিন",urea:"ইউরিয়া",cholesterol:"কোলেস্টেরল",triglyceride:"ট্রাইগ্লিসারাইড",hemoglobin:"হিমোগ্লোবিন",platelet:"প্লেটলেট",
  urine:"প্রস্রাব",blood:"রক্ত",sugar:"শর্করা",fasting:"খালি পেটে",random:"র‌্যান্ডম",ultrasound:"আল্ট্রাসনোগ্রাম",xray:"এক্স-রে",
  tab:"ট্যাব",tablet:"ট্যাবলেট",cap:"ক্যাপ",capsule:"ক্যাপসুল",syp:"সিরাপ",syrup:"সিরাপ",inj:"ইনজেকশন",injection:"ইনজেকশন",
  drop:"ড্রপ",drops:"ড্রপ",cream:"ক্রিম",ointment:"মলম",inhaler:"ইনহেলার",napa:"নাপা",seclo:"সেকলো",paracetamol:"প্যারাসিটামল",
  omeprazole:"ওমিপ্রাজল",esomeprazole:"ইসোমিপ্রাজল",metformin:"মেটফরমিন",amlodipine:"অ্যামলোডিপিন",losartan:"লোসার্টান",
  atorvastatin:"অ্যাটরভাস্টাটিন",azithromycin:"অ্যাজিথ্রোমাইসিন",cefixime:"সেফিক্সিম",ciprofloxacin:"সিপ্রোফ্লক্সাসিন",
  mohammad:"মোহাম্মদ",muhammad:"মোহাম্মদ",md:"মো.",ahmed:"আহমেদ",ahmmed:"আহমেদ",khan:"খান",rahman:"রহমান",islam:"ইসলাম",hossain:"হোসেন",
  hasan:"হাসান",ali:"আলী",uddin:"উদ্দিন",begum:"বেগম",akter:"আক্তার",khatun:"খাতুন",chowdhury:"চৌধুরী",sarker:"সরকার",
  farid:"ফারিদ",saad:"সাদ",kg:"কেজি",mg:"মি.গ্রা.",ml:"মি.লি.",gm:"গ্রাম",g:"গ্রাম",mcg:"মাইক্রোগ্রাম",iu:"আইইউ",
  years:"বছর",year:"বছর",months:"মাস",month:"মাস",days:"দিন",day:"দিন",male:"পুরুষ",female:"মহিলা",
};
const LETTER_BN: Record<string,string> = {a:"এ",b:"বি",c:"সি",d:"ডি",e:"ই",f:"এফ",g:"জি",h:"এইচ",i:"আই",j:"জে",k:"কে",l:"এল",m:"এম",n:"এন",o:"ও",p:"পি",q:"কিউ",r:"আর",s:"এস",t:"টি",u:"ইউ",v:"ভি",w:"ডব্লিউ",x:"এক্স",y:"ওয়াই",z:"জেড"};
const CONS: Record<string,string> = {kh:"খ",gh:"ঘ",chh:"ছ",ch:"চ",jh:"ঝ",th:"থ",dh:"ধ",ph:"ফ",bh:"ভ",sh:"শ",ng:"ং",b:"ব",c:"ক",d:"দ",f:"ফ",g:"গ",h:"হ",j:"জ",k:"ক",l:"ল",m:"ম",n:"ন",p:"প",q:"ক",r:"র",s:"স",t:"ট",v:"ভ",w:"ওয়",x:"ক্স",y:"য়",z:"জ"};
const VOWEL: Record<string,[string,string]> = {a:["আ","া"],e:["এ","ে"],i:["ই","ি"],o:["ও","ো"],u:["উ","ু"]};
function translitWord(w: string): string {
  const low = w.toLowerCase();
  if (RX_WORDS[low]) return RX_WORDS[low];
  if (/^[A-Z]$/.test(w)) return LETTER_BN[low];
  if (/^[A-Z]{2,}$/.test(w)) return low.split("").map(c => LETTER_BN[c] || c).join("");
  let out = "", i = 0, prevCons = false;
  while (i < low.length) {
    const two = low.slice(i, i + 2), three = low.slice(i, i + 3);
    if (three === "chh") { out += CONS.chh; i += 3; prevCons = true; continue; }
    if (two === "aa") { out += prevCons ? "া" : "আ"; i += 2; prevCons = false; continue; }
    if (two === "ee" || two === "ea") { out += prevCons ? "ী" : "ঈ"; i += 2; prevCons = false; continue; }
    if (two === "oo") { out += prevCons ? "ু" : "উ"; i += 2; prevCons = false; continue; }
    if (two === "ai") { out += prevCons ? "াই" : "আই"; i += 2; prevCons = false; continue; }
    if (two === "au" || two === "ou") { out += prevCons ? "াউ" : "আউ"; i += 2; prevCons = false; continue; }
    if (CONS[two]) { out += CONS[two]; i += 2; prevCons = true; continue; }
    const c = low[i];
    if (VOWEL[c]) { if (!(c === "e" && i === low.length - 1 && prevCons)) out += prevCons ? VOWEL[c][1] : VOWEL[c][0]; i++; prevCons = false; continue; }
    if (CONS[c]) { out += c === "c" && /[eiy]/.test(low[i + 1] || "") ? "স" : CONS[c]; i++; prevCons = true; continue; }
    out += c; i++; prevCons = false;
  }
  return out;
}
export function rxText(v: string|undefined|null, lang: RxLang): string {
  if (!v) return "";
  let s = String(v);
  if (lang === "en") {
    for (const [en, bn] of RX_PHRASES) s = s.split(bn).join(en);
    s = s.replace(/উদাহরণ রোগী/g, "Example Patient").replace(/ডা\./g, "Dr.").replace(/সহকারী অধ্যাপক/g, "Asst. Prof.")
      .replace(/সহযোগী অধ্যাপক/g, "Assoc. Prof.").replace(/অধ্যাপক/g, "Prof.").replace(/জ্বর/g, "Fever").replace(/দুর্বলতা/g, "weakness")
      .replace(/ভাইরাল/g, "Viral").replace(/কেজি/g, "kg").replace(/[০-৯]/g, d => String("০১২৩৪৫৬৭৮৯".indexOf(d)));
    return s;
  }
  for (const [en, bn] of RX_PHRASES) s = s.replace(new RegExp(en.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi"), bn);
  s = s.replace(/HbA1c/gi, "এইচবিএ১সি").replace(/(\d)\s*mg\b/gi, "$1 মি.গ্রা.").replace(/(\d)\s*ml\b/gi, "$1 মি.লি.").replace(/(\d)\s*kg\b/gi, "$1 কেজি");
  s = s.replace(/[A-Za-z]+(?:\.[A-Za-z]+)?/g, (w) => {
    if (/^tshastho\.com$/i.test(w)) return w;
    const parts = w.split(".");
    return parts.map(p => p ? translitWord(p) : "").join(parts.length > 1 && parts[1] ? "" : (w.endsWith(".") ? "" : ""));
  });
  return bnNum(s);
}
