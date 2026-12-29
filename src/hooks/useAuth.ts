"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export type AuthUser = {
  avatarUrl?: string | null;
  id: string;
  name: string | null;
  email: string;
  phone: string | null;
  role: string;
  status: string;
  isVerified: boolean;
  address: string | null;
  parentPharmacyId: string | null;
  staffRole: string | null;
  permissions: any;
  patientProfile?: any;
  doctorProfile?: any;
  pharmacyProfile?: any;
};

let inflight: Promise<AuthUser | null> | null = null;
let cached: { at: number; user: AuthUser | null } | null = null;
const listeners = new Set<(u: AuthUser | null) => void>();
function publish(u: AuthUser | null) { cached = { at: Date.now(), user: u }; listeners.forEach((fn) => fn(u)); }
const CLIENT_TTL = 30000;

function loadUser(): Promise<AuthUser | null> {
  if (cached && Date.now() - cached.at < CLIENT_TTL) return Promise.resolve(cached.user);
  if (inflight) return inflight;
  inflight = (async () => {
    // v16 session loss fix: slow compile/network timeout-e login-e pathabe na.
    // Sudhu 401/403 holei logged-out; onno fail-e retry, tarpor purano user-i thakbe.
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const ctl = new AbortController();
        const timer = setTimeout(() => ctl.abort(), 20000);
        let res: Response;
        try {
          res = await fetch("/api/auth/me", { credentials: "include", signal: ctl.signal });
        } finally { clearTimeout(timer); }
        if (res.status === 401 || res.status === 403) { publish(null); return null; }
        if (!res.ok) throw new Error(String(res.status));
        const data = await res.json();
        const u: AuthUser | null = data.user ?? null;
        publish(u);
        return u;
      } catch {
        if (attempt < 2) await new Promise((r) => setTimeout(r, 1500 * (attempt + 1)));
      }
    }
    return cached?.user ?? null; // session ache kina jana jayni — logout dhore nibe na
  })().finally(() => { inflight = null; });
  return inflight;
}

export function useAuth() {
  const router = useRouter();
  const fresh = cached && Date.now() - cached.at < CLIENT_TTL ? cached : null;
  const [user, setUser] = useState<AuthUser | null>(fresh ? fresh.user : null);
  const [loading, setLoading] = useState(!fresh);

  useEffect(() => {
    let mounted = true;
    const onAuth = (u: AuthUser | null) => { if (mounted) { setUser(u); setLoading(false); } };
    listeners.add(onAuth);
    loadUser().then((u) => {
      if (!mounted) return;
      setUser(u);
      setLoading(false);
    });
    return () => {
      mounted = false;
      listeners.delete(onAuth);
    };
  }, []);

  const logout = async () => {
    publish(null);
    try {
      await fetch("/api/auth/logout", { method: "POST", credentials: "include" });
    } finally {
      try { if (typeof navigator !== "undefined" && navigator.serviceWorker && navigator.serviceWorker.controller) navigator.serviceWorker.controller.postMessage("CLEAR_PAGES"); } catch {}
      router.push("/login");
    }
  };

  return { user, loading, logout };
}
