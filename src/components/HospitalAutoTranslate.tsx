"use client";

import { useEffect } from "react";
import { useLanguage } from "@/i18n/LanguageProvider";
import hospitalBn from "@/i18n/hospital-bn";

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const keys = Object.keys(hospitalBn).sort((a, b) => b.length - a.length);
const RE = new RegExp("(?<![A-Za-z])(?:" + keys.map(esc).join("|") + ")(?![A-Za-z])", "g");
const tr = (s: string) => s.replace(RE, (m) => hospitalBn[m] ?? m);
const BN = /[\u0980-\u09FF]/;

const orig = new WeakMap<Text, string>();
const out = new WeakMap<Text, string>();
const tracked = new Set<Text>();
const SKIP = new Set(["SCRIPT", "STYLE", "TEXTAREA", "CODE", "NOSCRIPT"]);
const ATTRS = ["placeholder", "title"];
const LS_MISSING = "tsh_i18n_missing";
const LS_DEBUG = "tsh_i18n_debug";

let dbg = false;
let missing = new Set<string>();
let copyBtn: HTMLButtonElement | null = null;

function ls(fn: () => void) { try { fn(); } catch {} }
function saveMissing() {
  ls(() => localStorage.setItem(LS_MISSING, JSON.stringify([...missing])));
  if (copyBtn) copyBtn.textContent = `Copy missing (${missing.size})`;
}
function mountButtons() {
  if (copyBtn || !dbg) return;
  const wrap = document.createElement("div");
  wrap.setAttribute("data-no-translate", "1");
  wrap.style.cssText = "position:fixed;left:12px;bottom:12px;z-index:99999;display:flex;gap:6px";
  const mk = (label: string, bg: string) => {
    const b = document.createElement("button");
    b.textContent = label;
    b.style.cssText = `background:${bg};color:#fff;border:0;border-radius:12px;padding:8px 12px;font:600 12px system-ui`;
    return b;
  };
  copyBtn = mk(`Copy missing (${missing.size})`, "#2563eb");
  copyBtn.onclick = () => {
    const text = [...missing].sort().join("\n");
    navigator.clipboard.writeText(text).then(
      () => { copyBtn!.textContent = "Copied ✓"; setTimeout(saveMissing, 1500); },
      () => { copyBtn!.textContent = "Copy failed"; },
    );
  };
  const clr = mk("Clear", "#64748b");
  clr.onclick = () => { missing = new Set(); saveMissing(); };
  wrap.append(copyBtn, clr);
  document.body.appendChild(wrap);
}

function translatePass() {
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
    acceptNode(n) {
      const p = (n as Text).parentElement;
      if (!p || SKIP.has(p.tagName) || p.closest(".doc, [data-no-translate]")) return NodeFilter.FILTER_REJECT;
      return NodeFilter.FILTER_ACCEPT;
    },
  });
  const nodes: Text[] = [];
  while (walker.nextNode()) nodes.push(walker.currentNode as Text);
  let added = false;
  for (const t of nodes) {
    const cur = t.nodeValue || "";
    if (!cur.trim() || out.get(t) === cur) continue;
    const nv = tr(cur);
    orig.set(t, cur);
    if (nv !== cur) { out.set(t, nv); t.nodeValue = nv; tracked.add(t); }
    else if (dbg) {
      const s = cur.replace(/\s+/g, " ").trim();
      if (/[A-Za-z]/.test(s) && !BN.test(s) && !/\d/.test(s) && s.length <= 80 && !missing.has(s)) { missing.add(s); added = true; }
    }
  }
  document.querySelectorAll("[placeholder],[title]").forEach((el) => {
    if (el.closest(".doc, [data-no-translate]")) return;
    for (const a of ATTRS) {
      const v = el.getAttribute(a);
      if (!v || el.getAttribute(`data-i18n-${a}-t`) === v) continue;
      const nv = tr(v);
      if (nv !== v) { el.setAttribute(`data-i18n-${a}-o`, v); el.setAttribute(`data-i18n-${a}-t`, nv); el.setAttribute(a, nv); }
      else if (dbg && /[A-Za-z]/.test(v) && !BN.test(v) && !/\d/.test(v) && v.length <= 80 && !missing.has(v)) { missing.add(v); added = true; }
    }
  });
  if (added) saveMissing();
}

function restorePass() {
  tracked.forEach((t) => {
    if (!t.isConnected) { tracked.delete(t); return; }
    if (out.get(t) === t.nodeValue) { t.nodeValue = orig.get(t) ?? t.nodeValue; out.delete(t); }
  });
  for (const a of ATTRS) {
    document.querySelectorAll(`[data-i18n-${a}-t]`).forEach((el) => {
      if (el.getAttribute(a) === el.getAttribute(`data-i18n-${a}-t`)) el.setAttribute(a, el.getAttribute(`data-i18n-${a}-o`) || "");
      el.removeAttribute(`data-i18n-${a}-t`);
      el.removeAttribute(`data-i18n-${a}-o`);
    });
  }
}

/** Translates hospital pages to Bangla (from src/i18n/hospital-bn.ts) when the language is bn.
 *  Add ?i18n=debug to a URL to collect untranslated strings (Copy missing button); ?i18n=off to stop. */
export default function HospitalAutoTranslate() {
  const { locale } = useLanguage();
  useEffect(() => {
    ls(() => {
      const q = new URLSearchParams(window.location.search).get("i18n");
      if (q === "debug") localStorage.setItem(LS_DEBUG, "1");
      if (q === "off") { localStorage.removeItem(LS_DEBUG); localStorage.removeItem(LS_MISSING); }
      dbg = localStorage.getItem(LS_DEBUG) === "1";
      if (dbg) { missing = new Set(JSON.parse(localStorage.getItem(LS_MISSING) || "[]")); mountButtons(); }
    });
    if (!dbg && copyBtn) { copyBtn.parentElement?.remove(); copyBtn = null; }
    if (locale !== "bn") { restorePass(); return; }
    let raf = 0;
    const run = () => { raf = 0; translatePass(); };
    const schedule = () => { if (!raf) raf = requestAnimationFrame(run); };
    run();
    const mo = new MutationObserver(schedule);
    mo.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
    return () => { mo.disconnect(); if (raf) cancelAnimationFrame(raf); };
  }, [locale]);
  return null;
}
