export type Lang = "EN" | "BN";
export const LETTER_TYPES = [
  { key: "APPOINTMENT", label: "Appointment letter" },
  { key: "CONFIRMATION", label: "Confirmation letter" },
  { key: "EXPERIENCE", label: "Experience certificate" },
  { key: "SALARY_CERT", label: "Salary certificate" },
  { key: "WARNING", label: "Warning letter" },
  { key: "CUSTOM", label: "Custom letter" },
] as const;

const T: Record<string, Record<Lang, { title: string; body: string }>> = {
  APPOINTMENT: {
    EN: { title: "Appointment Letter", body: "Date: {{today}}\n\nTo\n{{name}}\n\nSubject: Appointment Letter\n\nDear {{name}},\n\nWe are pleased to appoint you as {{designation}} at {{center}} with effect from {{joinDate}}.\n\nYour monthly gross salary will be {{salary}}. This appointment is subject to the policies of the organization and the applicable labour laws of Bangladesh.\n\nPlease sign and return a copy of this letter as your acceptance.\n\nSincerely,\nFor {{center}}" },
    BN: { title: "নিয়োগপত্র", body: "তারিখ: {{today}}\n\nপ্রতি\n{{name}}\n\nবিষয়: নিয়োগপত্র\n\nপ্রিয় {{name}},\n\nআপনাকে {{center}}-এ {{designation}} পদে {{joinDate}} তারিখ থেকে নিয়োগ প্রদান করা হলো।\n\nআপনার মাসিক মোট বেতন {{salary}}। এই নিয়োগ প্রতিষ্ঠানের নীতিমালা এবং বাংলাদেশের প্রচলিত শ্রম আইন সাপেক্ষে প্রযোজ্য।\n\nঅনুগ্রহ করে সম্মতির জন্য এই পত্রের একটি অনুলিপি স্বাক্ষর করে ফেরত দিন।\n\nধন্যবাদান্তে,\n{{center}}-এর পক্ষে" },
  },
  CONFIRMATION: {
    EN: { title: "Confirmation Letter", body: "Date: {{today}}\n\nTo\n{{name}}\n\nSubject: Confirmation of Employment\n\nDear {{name}},\n\nWe are pleased to inform you that, on successful completion of your probation period, your employment as {{designation}} at {{center}} is hereby confirmed.\n\nYour monthly gross salary is {{salary}}. All other terms and conditions of your appointment remain unchanged.\n\nWe wish you continued success.\n\nSincerely,\nFor {{center}}" },
    BN: { title: "চাকরি স্থায়ীকরণ পত্র", body: "তারিখ: {{today}}\n\nপ্রতি\n{{name}}\n\nবিষয়: চাকরি স্থায়ীকরণ\n\nপ্রিয় {{name}},\n\nআপনার শিক্ষানবিশকাল সফলভাবে সম্পন্ন হওয়ায় {{center}}-এ {{designation}} পদে আপনার চাকরি স্থায়ী করা হলো।\n\nআপনার মাসিক মোট বেতন {{salary}}। নিয়োগপত্রের অন্যান্য শর্তাবলী অপরিবর্তিত থাকবে।\n\nআপনার উত্তরোত্তর সাফল্য কামনা করি।\n\nধন্যবাদান্তে,\n{{center}}-এর পক্ষে" },
  },
  EXPERIENCE: {
    EN: { title: "Experience Certificate", body: "Date: {{today}}\n\nTO WHOM IT MAY CONCERN\n\nThis is to certify that {{name}} worked with {{center}} as {{designation}} from {{joinDate}} to {{exitDate}}.\n\nDuring this period, we found him/her sincere, hardworking and dedicated to the assigned duties. His/her conduct was satisfactory.\n\nWe wish him/her every success in future endeavours.\n\nSincerely,\nFor {{center}}" },
    BN: { title: "অভিজ্ঞতার সনদ", body: "তারিখ: {{today}}\n\nযাহার জন্য প্রযোজ্য\n\nপ্রত্যয়ন করা যাচ্ছে যে, {{name}} {{center}}-এ {{designation}} হিসেবে {{joinDate}} থেকে {{exitDate}} পর্যন্ত কর্মরত ছিলেন।\n\nএই সময়ে তিনি নিষ্ঠাবান, পরিশ্রমী এবং অর্পিত দায়িত্ব পালনে আন্তরিক ছিলেন। তাঁর আচরণ সন্তোষজনক ছিল।\n\nভবিষ্যৎ জীবনে তাঁর সাফল্য কামনা করি।\n\nধন্যবাদান্তে,\n{{center}}-এর পক্ষে" },
  },
  SALARY_CERT: {
    EN: { title: "Salary Certificate", body: "Date: {{today}}\n\nTO WHOM IT MAY CONCERN\n\nThis is to certify that {{name}} is employed with {{center}} as {{designation}} since {{joinDate}}.\n\nHis/her monthly gross salary is {{salary}}.\n\nThis certificate is issued upon his/her request for the purpose of ____________.\n\nSincerely,\nFor {{center}}" },
    BN: { title: "বেতন সনদ", body: "তারিখ: {{today}}\n\nযাহার জন্য প্রযোজ্য\n\nপ্রত্যয়ন করা যাচ্ছে যে, {{name}} {{joinDate}} তারিখ থেকে {{center}}-এ {{designation}} পদে কর্মরত আছেন।\n\nতাঁর মাসিক মোট বেতন {{salary}}।\n\nতাঁর অনুরোধের প্রেক্ষিতে ____________ প্রয়োজনে এই সনদ প্রদান করা হলো।\n\nধন্যবাদান্তে,\n{{center}}-এর পক্ষে" },
  },
  WARNING: {
    EN: { title: "Warning Letter", body: "Date: {{today}}\n\nTo\n{{name}}\n{{designation}}\n\nSubject: Warning\n\nDear {{name}},\n\nIt has come to our notice that [describe the incident/date here].\n\nThis is not in line with the policies of {{center}}. You are hereby warned to improve your conduct/performance immediately. Any repetition may lead to further disciplinary action as per the rules.\n\nPlease submit your written explanation within 3 working days.\n\nSincerely,\nFor {{center}}" },
    BN: { title: "সতর্কীকরণ পত্র", body: "তারিখ: {{today}}\n\nপ্রতি\n{{name}}\n{{designation}}\n\nবিষয়: সতর্কীকরণ\n\nপ্রিয় {{name}},\n\nআমাদের নজরে এসেছে যে, [ঘটনা/তারিখ এখানে লিখুন]।\n\nএটি {{center}}-এর নীতিমালার পরিপন্থী। আপনাকে অবিলম্বে আচরণ/কর্মদক্ষতা উন্নয়নের জন্য সতর্ক করা হলো। পুনরাবৃত্তি হলে বিধি অনুযায়ী আরও শৃঙ্খলামূলক ব্যবস্থা নেওয়া হতে পারে।\n\nঅনুগ্রহ করে ৩ কার্যদিবসের মধ্যে লিখিত ব্যাখ্যা দাখিল করুন।\n\nধন্যবাদান্তে,\n{{center}}-এর পক্ষে" },
  },
  CUSTOM: {
    EN: { title: "Letter", body: "Date: {{today}}\n\nTo\n{{name}}\n\nSubject: \n\nDear {{name}},\n\n\n\nSincerely,\nFor {{center}}" },
    BN: { title: "পত্র", body: "তারিখ: {{today}}\n\nপ্রতি\n{{name}}\n\nবিষয়: \n\nপ্রিয় {{name}},\n\n\n\nধন্যবাদান্তে,\n{{center}}-এর পক্ষে" },
  },
};

export function templateFor(type: string, lang: Lang) { return (T[type] || T.CUSTOM)[lang]; }
export function fmtDate(iso?: string | null) { return iso && /^\d{4}-\d{2}-\d{2}$/.test(iso) ? iso.slice(8) + "/" + iso.slice(5, 7) + "/" + iso.slice(0, 4) : ""; }
export function salaryText(gross: number | null | undefined, lang: Lang) {
  if (!gross) return lang === "BN" ? "চুক্তি অনুযায়ী" : "as per agreed terms";
  const n = Math.round(gross).toLocaleString("en-BD");
  return lang === "BN" ? n + " টাকা" : "BDT " + n;
}
export function fillLetter(body: string, v: Record<string, string>) { return body.replace(/\{\{(\w+)\}\}/g, (_, k) => (v[k] !== undefined && v[k] !== "" ? v[k] : "{{" + k + "}}")); }
