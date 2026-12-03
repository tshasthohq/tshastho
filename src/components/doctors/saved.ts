"use client";
import { useCallback, useEffect, useState } from "react";

// Doctors a person has hearted. Kept on this phone/browser only (localStorage), no account needed.
const KEY = "tsh_saved_doctors";
const read = (): string[] => {
  try { const v = JSON.parse(localStorage.getItem(KEY) || "[]"); return Array.isArray(v) ? v.filter((x) => typeof x === "string") : []; } catch { return []; }
};

export function useSavedDoctors() {
  const [ids, setIds] = useState<string[]>([]);
  useEffect(() => {
    setIds(read());
    const on = () => setIds(read());
    window.addEventListener("storage", on);
    window.addEventListener("tsh-saved", on);
    return () => { window.removeEventListener("storage", on); window.removeEventListener("tsh-saved", on); };
  }, []);
  const toggle = useCallback((id: string) => {
    const cur = read();
    const next = cur.includes(id) ? cur.filter((x) => x !== id) : [id, ...cur].slice(0, 200);
    try { localStorage.setItem(KEY, JSON.stringify(next)); } catch {}
    setIds(next);
    try { window.dispatchEvent(new Event("tsh-saved")); } catch {}
  }, []);
  return { ids, has: (id: string) => ids.includes(id), toggle };
}
