// Offline punch queue (localStorage). Items sync in order when the network returns.
const KEY = "diag_punch_queue";
export type QItem = { id: string; at: number; body: any; selfieData?: string };

export function readQ(): QItem[] {
  try { return JSON.parse(localStorage.getItem(KEY) || "[]"); } catch { return []; }
}
function writeQ(q: QItem[]) {
  try { localStorage.setItem(KEY, JSON.stringify(q)); } catch {}
}
export function enqueue(it: QItem) {
  const q = readQ(); q.push(it); writeQ(q); return q.length;
}
export function toDataUrl(b: Blob): Promise<string> {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(String(r.result));
    r.onerror = () => rej(r.error);
    r.readAsDataURL(b);
  });
}

let running = false;
export async function syncQueue(): Promise<{ sent: number; failed: string[]; left: number }> {
  const failed: string[] = [];
  let sent = 0;
  const q = readQ();
  if (running) return { sent, failed, left: q.length };
  running = true;
  try {
    while (q.length) {
      const it = q[0];
      try {
        const body = { ...it.body };
        if (it.selfieData && !body.selfieUrl) {
          const blob = await (await fetch(it.selfieData)).blob();
          const fd = new FormData();
          fd.append("file", blob, "selfie.jpg");
          const u = await fetch("/api/upload?private=1", { method: "POST", credentials: "include", body: fd });
          if (u.status === 401 || u.status >= 500) break;
          const ud = await u.json().catch(() => ({}));
          if (!u.ok || !ud.url) { failed.push(ud.error || "Selfie upload hoyni"); q.shift(); writeQ(q); continue; }
          body.selfieUrl = ud.url;
        }
        const r = await fetch("/api/diagnostic/hr/attendance/punch", {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...body, offline: true, clientTime: it.at }),
        });
        if (r.status === 401 || r.status >= 500) break; // keep, retry later
        const j = await r.json().catch(() => ({}));
        if (r.ok) sent++;
        else if (r.status !== 409) failed.push(j.message || "Punch sync hoyni");
        q.shift(); writeQ(q);
      } catch {
        break; // network error: keep the rest
      }
    }
  } finally { running = false; }
  return { sent, failed, left: q.length };
}
