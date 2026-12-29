"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { Bell, LogOut, Search, ChevronDown, ChevronRight, ChevronLeft, X, Menu, LifeBuoy, Home, Receipt, ClipboardPlus, FlaskConical, LayoutGrid, Moon, Sun } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useNotifications } from "@/hooks/useNotifications";
import { installPinFetch } from "@/lib/diagnostic/pinFetch";
import DesktopScale from "@/components/diagnostics/DesktopScale";
import { useVisibleNav } from "./nav";

function ago(iso: string) {
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
}


// v17: header-e staff-er asol role/custom role naam (sudhu "Staff" na)
function useRoleLabel(user: any) {
  const [label, setLabel] = useState("");
  useEffect(() => {
    if (!user) return;
    if (user.role !== "DIAGNOSTIC_STAFF") { setLabel("Owner"); return; }
    let live = true;
    fetch("/api/diagnostic/staff/me", { credentials: "include", cache: "no-store" })
      .then((r) => r.json()).then((d) => { if (live && d?.roleLabel) setLabel(d.roleLabel); })
      .catch(() => {});
    return () => { live = false; };
  }, [user?.id, user?.role]);
  return label || (user?.role === "DIAGNOSTIC_STAFF" ? "Staff" : "Owner");
}

function ThemeToggle({ compact = false }: { compact?: boolean }) {
  const [dark, setDark] = useState(false);
  useEffect(() => {
    const el = document.querySelector(".diag") as HTMLElement | null;
    const saved = (() => { try { return localStorage.getItem("diag-theme"); } catch { return null; } })();
    const isDark = saved ? saved === "dark" : window.matchMedia("(prefers-color-scheme: dark)").matches;
    setDark(isDark);
    if (el && saved) el.dataset.diagTheme = saved;
  }, []);
  const flip = () => {
    const next = dark ? "light" : "dark";
    setDark(!dark);
    const el = document.querySelector(".diag") as HTMLElement | null;
    if (el) el.dataset.diagTheme = next;
    try { localStorage.setItem("diag-theme", next); } catch {}
  };
  return (
    <button onClick={flip} aria-label={dark ? "Light mode" : "Dark mode"} title={dark ? "Light mode" : "Dark mode"}
      className={`flex ${compact ? "h-10 w-10" : "h-11 w-11"} items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-50`}>
      {dark ? <Sun size={compact ? 18 : 19} /> : <Moon size={compact ? 18 : 19} />}
    </button>
  );
}

function Top() {
  const { user } = useAuth();
  const router = useRouter();
  const { notifications, unread } = useNotifications({ sound: false, intervalMs: 30000 });
  const [q, setQ] = useState("");
  const [bell, setBell] = useState(false);
  const [menu, setMenu] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const f = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) { setBell(false); setMenu(false); } };
    document.addEventListener("mousedown", f);
    return () => document.removeEventListener("mousedown", f);
  }, []);
  const logout = async () => {
    try { await fetch("/api/auth/logout", { method: "POST" }); } catch {}
    document.cookie = "userRole=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT";
    router.push("/login");
  };
  const name = user?.name || "Owner";
  const role = useRoleLabel(user);
  return (
    <header ref={ref} className="sticky top-0 z-30 hidden print:hidden items-center gap-4 border-b border-slate-100 bg-white/85 px-8 py-3.5 backdrop-blur-xl min-[900px]:flex">
      <form onSubmit={(e) => { e.preventDefault(); if (q.trim()) router.push(`/diagnostic/orders?q=${encodeURIComponent(q.trim())}`); }} className="relative max-w-[520px] flex-1">
        <Search size={17} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search orders, patients, invoice no…" className="h-11 w-full rounded-full border border-slate-200 bg-slate-50 pl-11 pr-4 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-100" />
      </form>
      <div className="ml-auto flex items-center gap-3">
        <ThemeToggle />
        <div className="relative">
          <button onClick={() => { setBell(!bell); setMenu(false); }} aria-label="Notifications" className="relative flex h-11 w-11 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50">
            <Bell size={19} />
            {unread > 0 && <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-black text-white ring-2 ring-white">{unread > 99 ? "99+" : unread}</span>}
          </button>
          {bell && (
            <div className="absolute right-0 top-14 z-40 w-[360px] overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-2xl">
              <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3"><p className="text-sm font-black text-slate-900">Notifications</p><button onClick={() => setBell(false)} className="text-slate-400"><X size={16} /></button></div>
              <div className="max-h-[360px] overflow-y-auto">
                {notifications.length === 0 && <p className="px-4 py-8 text-center text-sm text-slate-400">No notifications yet</p>}
                {notifications.slice(0, 8).map((n: any) => (
                  <button key={n.id} onClick={() => { setBell(false); if (n.link) router.push(n.link); }} className={`flex w-full gap-3 border-b border-slate-50 px-4 py-3 text-left transition hover:bg-slate-50 ${n.isRead ? "" : "bg-blue-50/50"}`}>
                    <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${n.isRead ? "bg-slate-200" : "bg-blue-500"}`} />
                    <span className="min-w-0"><span className="block truncate text-[13px] font-bold text-slate-800">{n.title}</span><span className="line-clamp-2 text-xs text-slate-500">{n.message}</span><span className="mt-0.5 block text-[11px] text-slate-400">{ago(n.createdAt)}</span></span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
        <div className="relative">
          <button onClick={() => { setMenu(!menu); setBell(false); }} className="flex items-center gap-3 rounded-full border border-slate-200 bg-white py-1.5 pl-1.5 pr-4 transition hover:bg-slate-50">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-blue-600 to-cyan-600 text-sm font-black text-white">{name.trim().charAt(0).toUpperCase()}</span>
            <span className="text-left leading-tight"><span className="block max-w-[140px] truncate text-sm font-bold text-slate-900">{name}</span><span className="block text-[11px] font-semibold text-slate-500">{role}</span></span>
            <ChevronDown size={15} className="text-slate-400" />
          </button>
          {menu && (
            <div className="absolute right-0 top-14 z-40 w-52 overflow-hidden rounded-2xl border border-slate-100 bg-white p-1.5 shadow-2xl">
              <button onClick={logout} className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-semibold text-rose-600 transition hover:bg-rose-50"><LogOut size={16} /> Log out</button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

function Side() {
  const { user } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const groups = useVisibleNav(user?.role);
  const logout = async () => {
    try { await fetch("/api/auth/logout", { method: "POST" }); } catch {}
    document.cookie = "userRole=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT";
    router.push("/login");
  };
  return (
    <aside className="hidden print:hidden w-[250px] shrink-0 flex-col bg-gradient-to-b from-[#1d5fe0] via-[#1b4fc4] to-[#123a9c] text-white shadow-[8px_0_40px_-12px_rgba(29,78,216,.45)] min-[900px]:flex">
      <div className="px-5 pb-3 pt-5">
        <Link href="/diagnostic" className="flex items-center rounded-2xl bg-white px-4 py-2.5 shadow-lg shadow-blue-900/20">
          <Image src="/logo.png" alt="Tshastho" width={128} height={32} className="h-8 w-auto object-contain" priority />
        </Link>
      </div>
      <nav className="flex-1 px-3 pb-4 pt-2">
        {groups.map((g, gi) => (
          <div key={g.title} className={gi ? "mt-2 border-t border-white/10 pt-2" : ""}>
            {g.items.map((i) => {
              const base = i.href.split("?")[0];
              const longer = groups.some((gg) => gg.items.some((o) => { const ob = o.href.split("?")[0]; return ob !== base && ob.startsWith(base + "/") && (pathname === ob || pathname.startsWith(ob + "/")); }));
              const active = base === "/diagnostic" ? pathname === base : (pathname === base || pathname.startsWith(base + "/")) && !longer;
              return (
                <Link key={i.href} href={i.href} className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-[14px] font-semibold transition ${active ? "bg-white text-blue-900 shadow-lg ring-1 ring-white" : "text-white hover:bg-white/15 hover:text-white"}`}>
                  <i.icon size={18} className={active ? "text-blue-700" : "text-cyan-100"} /> {i.label}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>
      <div className="p-4">
        <button onClick={logout} className="flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-rose-600 to-red-500 py-3 text-sm font-black shadow-lg shadow-red-900/30 transition hover:brightness-110"><LogOut size={16} /> Log Out</button>
      </div>
    </aside>
  );
}


function Mobile() {
  const { user } = useAuth();
  const router = useRouter();
  const pathname = usePathname() || "";
  const groups = useVisibleNav(user?.role);
  const items = groups.flatMap((g) => g.items);
  const hrefs = new Set(items.map((i) => i.href));
  const { notifications, unread } = useNotifications({ sound: false, intervalMs: 30000 });
  const [open, setOpen] = useState(false);
  const [bell, setBell] = useState(false);
  const [q, setQ] = useState("");
  useEffect(() => { setOpen(false); setBell(false); }, [pathname]);
  useEffect(() => {
    if (!open) return;
    const o = document.body.style.overflow; document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = o; };
  }, [open]);
  const logout = async () => {
    try { await fetch("/api/auth/logout", { method: "POST" }); } catch {}
    document.cookie = "userRole=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT";
    router.push("/login");
  };
  const name = user?.name || "Owner";
  const role = useRoleLabel(user);
  const shownGroups = groups.map((g) => ({ ...g, items: g.items.filter((i) => !q.trim() || i.label.toLowerCase().includes(q.trim().toLowerCase()) || g.title.toLowerCase().includes(q.trim().toLowerCase())) })).filter((g) => g.items.length);
  const shown = shownGroups.flatMap((g) => g.items);
  const isActive = (href: string) => {
    const base = href.split("?")[0];
    const longer = items.some((o) => { const ob = o.href.split("?")[0]; return ob !== base && ob.startsWith(base + "/") && (pathname === ob || pathname.startsWith(ob + "/")); });
    return base === "/diagnostic" ? pathname === base : (pathname === base || pathname.startsWith(base + "/")) && !longer;
  };
  const tabs = [
    { href: "/diagnostic", label: "Home", icon: Home },
    { href: "/diagnostic/reception", label: "Reception", icon: ClipboardPlus },
    { href: "/diagnostic/lab", label: "Lab", icon: FlaskConical },
    { href: "/diagnostic/orders", label: "Orders", icon: Receipt },
    { href: "#more", label: "More", icon: LayoutGrid },
  ].filter((t) => t.href === "/diagnostic" || t.href === "#more" || hrefs.has(t.href));
  return (
    <div className="min-[900px]:hidden print:hidden">
      <header className="sticky top-0 z-[9980] flex items-center gap-3 border-b border-slate-100 bg-white/90 px-3.5 py-2.5 backdrop-blur-xl">
        <button onClick={() => setOpen(true)} aria-label="Menu" className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700"><Menu size={20} /></button>
        <Link href="/diagnostic" className="flex items-center"><Image src="/logo.png" alt="Tshastho" width={120} height={30} className="h-7 w-auto object-contain" priority /></Link>
        <ThemeToggle compact />
        <div className="relative">
          <button onClick={() => setBell(!bell)} aria-label="Notifications" className="relative flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600">
            <Bell size={18} />
            {unread > 0 && <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-black text-white ring-2 ring-white">{unread > 99 ? "99+" : unread}</span>}
          </button>
          {bell && (
            <div className="absolute right-0 top-12 z-40 w-[min(88vw,340px)] overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-2xl">
              <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3"><p className="text-sm font-black text-slate-900">Notifications</p><button onClick={() => setBell(false)} className="text-slate-400"><X size={16} /></button></div>
              <div className="max-h-[60vh] overflow-y-auto">
                {notifications.length === 0 && <p className="px-4 py-8 text-center text-sm text-slate-400">No notifications yet</p>}
                {notifications.slice(0, 8).map((n: any) => (
                  <button key={n.id} onClick={() => { setBell(false); if (n.link) router.push(n.link); }} className={`flex w-full gap-3 border-b border-slate-50 px-4 py-3 text-left ${n.isRead ? "" : "bg-blue-50/50"}`}>
                    <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${n.isRead ? "bg-slate-200" : "bg-blue-500"}`} />
                    <span className="min-w-0"><span className="block truncate text-[13px] font-bold text-slate-800">{n.title}</span><span className="line-clamp-2 text-xs text-slate-500">{n.message}</span><span className="mt-0.5 block text-[11px] text-slate-400">{ago(n.createdAt)}</span></span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
        <Link href="/diagnostic/account-settings" aria-label="Profile" className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-blue-600 to-cyan-600 text-sm font-black text-white">{name.trim().charAt(0).toUpperCase()}</Link>
      </header>

      {open && (
        <div className="fixed inset-0 z-[9995]">
          <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm" onClick={() => setOpen(false)} />
          <aside className="diag-drawer absolute inset-y-0 left-0 flex w-[320px] max-w-[88vw] flex-col rounded-r-3xl shadow-2xl">
            <div className="flex items-start justify-between px-4 pb-2 pt-4">
              <Image src="/logo.png" alt="Tshastho" width={128} height={32} className="h-8 w-auto object-contain" />
              <button onClick={() => setOpen(false)} aria-label="Close menu" className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-blue-600 shadow"><ChevronLeft size={20} /></button>
            </div>
            <div className="mx-3 mb-2 flex items-center gap-3 rounded-2xl bg-white p-3 shadow-sm">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-600 to-cyan-600 text-base font-black text-white">{name.trim().charAt(0).toUpperCase()}</span>
              <div className="min-w-0"><p className="truncate text-sm font-black text-slate-900">{name}</p><p className="text-[11px] font-semibold text-slate-500">{role} · Diagnostic Center</p></div>
            </div>
            <div className="relative mx-3 mb-2">
              <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-blue-500" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search menu..." className="h-11 w-full rounded-full border border-slate-200 bg-white pl-10 pr-4 text-sm text-slate-800 outline-none placeholder:text-slate-400 focus:border-blue-400" />
            </div>
            <nav className="flex-1 overflow-y-auto px-3 pb-2">
              {shown.length === 0 && <p className="px-3 py-6 text-center text-sm text-slate-400">No menu found</p>}
              {shownGroups.map((g) => (
                <div key={g.title} className="mb-1">
                  <p className="px-3.5 pb-1 pt-3 text-[11px] font-black uppercase tracking-[.14em] text-slate-500">{g.title} · {g.items.length}</p>
                  <div className="space-y-0.5">
                  {g.items.map((i) => {
                    const a = isActive(i.href);
                    return (
                      <Link key={i.href} href={i.href} className={`flex min-h-[48px] items-center gap-3 rounded-2xl px-3.5 py-2.5 text-[15px] font-semibold transition ${a ? "bg-gradient-to-r from-[#0456a8] via-[#0ea0a9] to-[#20b884] text-white shadow-md shadow-blue-500/30" : "text-slate-700 active:bg-blue-50"}`}>
                        <i.icon size={19} className={a ? "text-white" : "text-blue-600"} />
                        <span className="flex-1">{i.label}</span>
                        <ChevronRight size={16} className={a ? "text-white" : "text-slate-400"} />
                      </Link>
                    );
                  })}
                  </div>
                </div>
              ))}
            </nav>
            <div className="space-y-2 p-3">
              <Link href="/diagnostic/help" className="flex items-center gap-3 rounded-2xl bg-white p-3 shadow-sm">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-50 text-blue-600"><LifeBuoy size={20} /></span>
                <span className="flex-1 leading-tight"><span className="block text-sm font-black text-slate-900">Need Help?</span><span className="text-xs text-slate-500">Contact Support</span></span>
                <ChevronRight size={16} className="text-slate-400" />
              </Link>
              <button onClick={logout} className="flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-emerald-500 to-cyan-500 py-3 text-sm font-black text-white shadow-lg shadow-emerald-500/25"><LogOut size={16} /> Log Out</button>
            </div>
          </aside>
        </div>
      )}

      <nav aria-label="Diagnostic" className="diag-bottomnav fixed inset-x-0 bottom-0 z-[9990] flex justify-around gap-1 rounded-t-3xl border-t border-slate-100 px-2 pb-[max(8px,env(safe-area-inset-bottom))] pt-2 shadow-[0_-10px_30px_rgba(15,23,42,.10)] backdrop-blur-xl">
        {tabs.map((t) => {
          const a = t.href === "#more" ? !tabs.some((o) => o.href !== "#more" && isActive(o.href)) : isActive(t.href);
          const inner = (
            <span className={`flex min-h-[52px] w-full flex-col items-center justify-center gap-0.5 rounded-2xl px-1 py-1.5 text-[11px] font-bold ${a ? "diag-tab-active" : "text-slate-500"}`}>
              <t.icon size={22} />
              <span className="max-w-full truncate">{t.label}</span>
            </span>
          );
          return t.href === "#more" ? (
            <button key={t.href} type="button" onClick={() => setOpen(true)} aria-label="More menu — sob page" className="min-w-0 flex-1">{inner}</button>
          ) : (
            <Link key={t.href} href={t.href} className="min-w-0 flex-1">{inner}</Link>
          );
        })}
      </nav>
    </div>
  );
}

export default function Shell({ children }: { children: ReactNode }) {
  useEffect(() => { installPinFetch(); }, []);
  return (
    <DesktopScale>
      <div className="flex min-h-screen items-stretch">
        <Side />
        <div className="min-w-0 flex-1">
          <Mobile />
          <Top />
          <main className="px-3.5 pb-[calc(150px+env(safe-area-inset-bottom))] pt-3.5 min-[900px]:px-8 min-[900px]:pb-7 min-[900px]:pt-7"><div className="mx-auto max-w-[1230px]">{children}</div></main>
        </div>
      </div>
    </DesktopScale>
  );
}
