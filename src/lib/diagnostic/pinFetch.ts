// Wraps window.fetch once: if a /api/diagnostic call answers 403 {pinRequired},
// ask the owner for the HR PIN, cache it for 5 minutes, and retry with x-hr-pin.
let installed = false;
let cached: { pin: string; at: number } | null = null;
const TTL = 5 * 60 * 1000;

export function installPinFetch() {
  if (installed || typeof window === "undefined") return;
  installed = true;
  const orig = window.fetch.bind(window);
  window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.toString() : (input as Request).url;
    const mine = url.includes("/api/diagnostic");
    const withPin = (pin: string) => {
      const h = new Headers(init?.headers || {});
      h.set("x-hr-pin", pin);
      return { ...(init || {}), headers: h };
    };
    let res: Response;
    if (mine && cached && Date.now() - cached.at < TTL) res = await orig(input, withPin(cached.pin));
    else res = await orig(input, init);
    if (!mine || res.status !== 403) return res;
    for (let i = 0; i < 3; i++) {
      let j: any = null;
      try { j = await res.clone().json(); } catch {}
      if (!j?.pinRequired) return res;
      const pin = window.prompt((i ? j.error + "\n" : "") + "HR PIN din:");
      if (!pin) { cached = null; return res; }
      res = await orig(input, withPin(pin));
      if (res.status !== 403) { cached = { pin, at: Date.now() }; return res; }
      cached = null;
    }
    return res;
  };
}
