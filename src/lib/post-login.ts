const KEY = "tsh_next";
const DAY = 24 * 60 * 60 * 1000;
const SAFE = /^\/blood-bank(\/[a-z-]*)?$/;

export function saveNext(path: string): void {
  try {
    if (SAFE.test(path)) localStorage.setItem(KEY, JSON.stringify({ p: path, t: Date.now() }));
  } catch {}
}

export function clearNext(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {}
}

/** Returns the saved page (once) if it is safe and fresh, else the fallback. */
export function takeNext(fallback: string): string {
  try {
    const raw = localStorage.getItem(KEY);
    localStorage.removeItem(KEY);
    if (!raw) return fallback;
    const v = JSON.parse(raw);
    if (typeof v?.p === "string" && SAFE.test(v.p) && Date.now() - Number(v.t) < DAY) return v.p;
  } catch {}
  return fallback;
}
