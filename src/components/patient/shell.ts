"use client";
import { createContext, useContext } from "react";
import type { AuthUser } from "@/hooks/useAuth";

// Layout theke home page e data pathanor jaiga (ek-i data duibar fetch hoy na)
export type PatientShell = {
  user: AuthUser | null;
  logout: () => void;
  unread: number;
  notifications: any[];
  notifLoading: boolean;
  markRead: (id: string) => void;
  // undefined = loading, null = load hoyni
  appointments: any[] | null | undefined;
  reloadAppointments: () => void;
  openMenu: () => void;
};

export const PatientShellContext = createContext<PatientShell>({
  user: null,
  logout: () => {},
  unread: 0,
  notifications: [],
  notifLoading: true,
  markRead: () => {},
  appointments: undefined,
  reloadAppointments: () => {},
  openMenu: () => {},
});

export const usePatientShell = () => useContext(PatientShellContext);

export const ACTIVE_APPOINTMENT = ["REQUESTED", "CONFIRMED", "PATIENT_CONFIRMED", "RESCHEDULED"];

/** Local date as YYYY-MM-DD (toISOString UTC date dey, tai nijer moto banano) */
export function localDay(d: Date = new Date()) {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** "09:30", "9:30 PM" -> minutes */
function minutes(time: string) {
  const m = /(\d{1,2}):(\d{2})\s*([ap])?/i.exec(time || "");
  if (!m) return 0;
  let h = Number(m[1]);
  if (m[3]) h = (h % 12) + (m[3].toLowerCase() === "p" ? 12 : 0);
  return h * 60 + Number(m[2]);
}

/** Aaj ba porer active appointment, sobcheye kacher ta age */
export function upcomingAppointments(list: any[] | null | undefined) {
  const today = localDay();
  return (list || [])
    .filter((a) => ACTIVE_APPOINTMENT.includes(a.status) && String(a.date).slice(0, 10) >= today)
    .sort((a, b) => String(a.date).localeCompare(String(b.date)) || minutes(a.time) - minutes(b.time));
}

export function initials(name?: string | null) {
  const parts = String(name || "").replace(/^(dr\.?|prof\.?|md\.?)\s+/i, "").trim().split(/\s+/).filter(Boolean);
  return parts.slice(0, 2).map((p) => Array.from(p)[0]).join("").toUpperCase();
}
