// Provider-swappable SMS layer. Key .env-e dile-i chalu hoy; na dile "disabled" return kore.
// .env: SMS_PROVIDER=bulksmsbd|greenweb|log  SMS_API_KEY=...  SMS_SENDER_ID=...
export type SmsResult = { ok: boolean; mode: "sent" | "disabled" | "log" | "error"; message?: string };

export function normalizeBd(p: string): string | null {
  let x = String(p || "").replace(/\D/g, "");
  if (x.startsWith("880")) x = x.slice(2);
  if (x.startsWith("0")) x = x.slice(1);
  return /^1[3-9]\d{8}$/.test(x) ? "880" + x : null;
}

type Adapter = (to: string, text: string, key: string, sender: string) => Promise<SmsResult>;

const adapters: Record<string, Adapter> = {
  // Provider docs-er sathe key paoar por ekbar mile nio.
  bulksmsbd: async (to, text, key, sender) => {
    const u = new URL("http://bulksmsbd.net/api/smsapi");
    u.search = new URLSearchParams({ api_key: key, type: "text", number: to, senderid: sender, message: text }).toString();
    const r = await fetch(u, { method: "GET" });
    const t = await r.text();
    return r.ok ? { ok: true, mode: "sent", message: t.slice(0, 200) } : { ok: false, mode: "error", message: t.slice(0, 200) };
  },
  greenweb: async (to, text, key) => {
    const r = await fetch("https://api.greenweb.com.bd/api.php", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ token: key, to, message: text }).toString(),
    });
    const t = await r.text();
    return r.ok ? { ok: true, mode: "sent", message: t.slice(0, 200) } : { ok: false, mode: "error", message: t.slice(0, 200) };
  },
  log: async (to, text) => {
    console.log("[SMS:log]", to, text);
    return { ok: true, mode: "log" };
  },
};

export function smsEnabled() {
  const p = (process.env.SMS_PROVIDER || "").toLowerCase();
  return !!adapters[p] && (p === "log" || !!process.env.SMS_API_KEY);
}

export async function sendProviderSms(phone: string, text: string): Promise<SmsResult> {
  const p = (process.env.SMS_PROVIDER || "").toLowerCase();
  if (!smsEnabled()) return { ok: false, mode: "disabled", message: "SMS provider set kora nai" };
  const to = normalizeBd(phone);
  if (!to) return { ok: false, mode: "error", message: "Phone number thik nai" };
  try {
    return await adapters[p](to, text.slice(0, 640), process.env.SMS_API_KEY || "", process.env.SMS_SENDER_ID || "");
  } catch (e: any) {
    return { ok: false, mode: "error", message: String(e?.message || e).slice(0, 200) };
  }
}
