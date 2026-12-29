import DiagnosticNav from "@/components/diagnostic/DiagnosticNav";
import DiagnosticFrame from "@/components/diagnostic/dashboard/Frame";

// Purono page gulor orange ke brand blue-teal e bodlay
const THEME = `
.diag .bg-orange-600{background-image:linear-gradient(135deg,#1d4ed8,#0891b2);background-color:#1d4ed8}
.diag .hover\\:bg-orange-700:hover{background-color:#1e40af}
.diag .text-orange-600,.diag .text-orange-700,.diag .text-orange-800{color:#1d4ed8}
.diag .bg-orange-50{background-color:#eff6ff}
.diag .border-orange-100{border-color:#dbeafe}
.diag .rounded-xl{border-radius:1rem}
.diag .shadow-sm{box-shadow:0 8px 30px rgba(15,23,42,.06)}
.diag .bg-orange-600.text-white,.diag .bg-orange-600 *{color:#fff}
.diag input:not([type=checkbox]):not([type=radio]):focus,.diag select:focus,.diag textarea:focus{outline:none;border-color:#60a5fa;box-shadow:0 0 0 4px rgba(37,99,235,.12)}
.diag table thead th{font-weight:800}

/* ===== Diagnostic mobile premium + light/dark (v6 approved) =====
   Logo: #0456A8 -> #0672CA -> #0EA0A9 -> #20B884 -> #47C799 */
.diag{color-scheme:light;--d-ink:#0d2a43;--d-muted:#47617a;--d-surface:#ffffff;--d-line:#d6e7ee;color:var(--d-ink)}
.diag .text-slate-400{color:#5a7186}
.diag .text-slate-500{color:#47617a}
.diag input::placeholder,.diag textarea::placeholder{color:#6b8299;opacity:1}
.diag input:not([type=checkbox]):not([type=radio]):not([type=file]),.diag select,.diag textarea{background-color:#fff;color:var(--d-ink)}
.diag input:-webkit-autofill,.diag select:-webkit-autofill,.diag textarea:-webkit-autofill{-webkit-box-shadow:0 0 0 60px #fff inset;-webkit-text-fill-color:var(--d-ink)}
.diag .diag-bottomnav{background:rgba(255,255,255,.96)}
.diag .diag-drawer{background:linear-gradient(180deg,#ffffff,#eef6fd 55%,#e6f7f2)}
.diag .diag-tab-active{background:linear-gradient(120deg,#0456a8,#0ea0a9 55%,#20b884);color:#fff;box-shadow:0 8px 20px -8px rgba(6,114,202,.65)}
.diag .diag-tab-active *{color:#fff}
@media (max-width:899px){
  .diag{overflow-x:clip;max-width:100vw}
  .diag img,.diag svg,.diag video,.diag canvas{max-width:100%}
  .diag .text-\[10px\],.diag .text-\[11px\]{font-size:12px;line-height:1.35}
  .diag input:not([type=checkbox]):not([type=radio]):not([type=file]):not([type=hidden]),.diag select{font-size:16px;min-height:48px}
  .diag textarea{font-size:16px}
  .diag button{min-height:44px}
  .diag .overflow-x-auto{-webkit-overflow-scrolling:touch;overscroll-behavior-x:contain;scrollbar-width:thin;
    -webkit-mask-image:linear-gradient(to right,#000 92%,transparent);mask-image:linear-gradient(to right,#000 92%,transparent)}
  .diag table{font-size:13.5px}
  .diag .grid-cols-3,.diag .grid-cols-4{grid-template-columns:repeat(2,minmax(0,1fr))}
  .diag .grid-cols-5,.diag .grid-cols-6{grid-template-columns:repeat(3,minmax(0,1fr))}
  .diag .min-w-\[240px\]{min-width:min(240px,100%)}
}
@media screen and (prefers-color-scheme:dark){
  .diag:not([data-diag-theme="light"]){color-scheme:dark;--d-ink:#f2f8fc;--d-muted:#a9c0d4;--d-surface:#0d2438;--d-line:#1e3d59;
    background-color:#071826!important;color:#eaf4fb;
    background-image:radial-gradient(60% 45% at 12% 0%,rgba(6,114,202,.28) 0%,transparent 60%),radial-gradient(50% 40% at 92% 8%,rgba(32,184,132,.20) 0%,transparent 60%)!important}
  .diag:not([data-diag-theme="light"]) .bg-white,.diag:not([data-diag-theme="light"]) .bg-white\/85,.diag:not([data-diag-theme="light"]) .bg-white\/90,.diag:not([data-diag-theme="light"]) .bg-white\/95{background-color:#0d2438}
  .diag:not([data-diag-theme="light"]) .bg-slate-50{background-color:#0a1f33}
  .diag:not([data-diag-theme="light"]) .bg-slate-100{background-color:#122c44}
  .diag:not([data-diag-theme="light"]) .bg-slate-200{background-color:#1a3a56}
  .diag:not([data-diag-theme="light"]) .bg-slate-900{background-color:#0d2438}
  .diag:not([data-diag-theme="light"]) .bg-blue-50,.diag:not([data-diag-theme="light"]) .bg-sky-50,.diag:not([data-diag-theme="light"]) .bg-cyan-50,.diag:not([data-diag-theme="light"]) .bg-teal-50,.diag:not([data-diag-theme="light"]) .bg-emerald-50,.diag:not([data-diag-theme="light"]) .bg-green-50{background-color:#0c2f3a}
  .diag:not([data-diag-theme="light"]) .bg-blue-100,.diag:not([data-diag-theme="light"]) .bg-sky-100,.diag:not([data-diag-theme="light"]) .bg-cyan-100,.diag:not([data-diag-theme="light"]) .bg-teal-100,.diag:not([data-diag-theme="light"]) .bg-emerald-100,.diag:not([data-diag-theme="light"]) .bg-green-100{background-color:#11404a}
  .diag:not([data-diag-theme="light"]) .bg-rose-50,.diag:not([data-diag-theme="light"]) .bg-red-50,.diag:not([data-diag-theme="light"]) .bg-pink-50{background-color:#3a1622}
  .diag:not([data-diag-theme="light"]) .bg-rose-100,.diag:not([data-diag-theme="light"]) .bg-red-100{background-color:#4a1c2c}
  .diag:not([data-diag-theme="light"]) .bg-amber-50,.diag:not([data-diag-theme="light"]) .bg-orange-50,.diag:not([data-diag-theme="light"]) .bg-yellow-50{background-color:#3a2a10}
  .diag:not([data-diag-theme="light"]) .bg-amber-100,.diag:not([data-diag-theme="light"]) .bg-orange-100{background-color:#4a3614}
  .diag:not([data-diag-theme="light"]) .bg-violet-50,.diag:not([data-diag-theme="light"]) .bg-purple-50,.diag:not([data-diag-theme="light"]) .bg-indigo-50{background-color:#271a44}
  .diag:not([data-diag-theme="light"]) .bg-violet-100,.diag:not([data-diag-theme="light"]) .bg-purple-100{background-color:#322257}
  .diag:not([data-diag-theme="light"]) .from-white,.diag:not([data-diag-theme="light"]) .from-blue-50,.diag:not([data-diag-theme="light"]) .from-emerald-50,.diag:not([data-diag-theme="light"]) .from-rose-50,.diag:not([data-diag-theme="light"]) .from-amber-50,.diag:not([data-diag-theme="light"]) .from-slate-50,.diag:not([data-diag-theme="light"]) .from-violet-50,.diag:not([data-diag-theme="light"]) .from-sky-50,.diag:not([data-diag-theme="light"]) .from-teal-50{--tw-gradient-from:#102b44 var(--tw-gradient-from-position);--tw-gradient-to:rgba(16,43,68,0) var(--tw-gradient-to-position);--tw-gradient-stops:var(--tw-gradient-from),var(--tw-gradient-to)}
  .diag:not([data-diag-theme="light"]) .via-blue-50\/60{--tw-gradient-stops:var(--tw-gradient-from),#0e2a42 var(--tw-gradient-via-position),var(--tw-gradient-to)}
  .diag:not([data-diag-theme="light"]) .to-white,.diag:not([data-diag-theme="light"]) .to-sky-50,.diag:not([data-diag-theme="light"]) .to-teal-50{--tw-gradient-to:#0d2438 var(--tw-gradient-to-position)}
  .diag:not([data-diag-theme="light"]) .text-slate-900,.diag:not([data-diag-theme="light"]) .text-slate-800,.diag:not([data-diag-theme="light"]) .text-slate-700{color:#f2f8fc}
  .diag:not([data-diag-theme="light"]) .text-slate-600{color:#c7d9e8}
  .diag:not([data-diag-theme="light"]) .text-slate-500{color:#a9c0d4}
  .diag:not([data-diag-theme="light"]) .text-slate-400{color:#93aec4}
  .diag:not([data-diag-theme="light"]) .text-slate-300{color:#b9cede}
  .diag:not([data-diag-theme="light"]) .text-blue-600,.diag:not([data-diag-theme="light"]) .text-blue-700,.diag:not([data-diag-theme="light"]) .text-blue-800,.diag:not([data-diag-theme="light"]) .text-sky-600,.diag:not([data-diag-theme="light"]) .text-sky-700{color:#7cc4ff}
  .diag:not([data-diag-theme="light"]) .text-cyan-600,.diag:not([data-diag-theme="light"]) .text-cyan-700,.diag:not([data-diag-theme="light"]) .text-cyan-800{color:#67e8f9}
  .diag:not([data-diag-theme="light"]) .text-teal-600,.diag:not([data-diag-theme="light"]) .text-teal-700,.diag:not([data-diag-theme="light"]) .text-teal-800,.diag:not([data-diag-theme="light"]) .text-emerald-600,.diag:not([data-diag-theme="light"]) .text-emerald-700,.diag:not([data-diag-theme="light"]) .text-emerald-800,.diag:not([data-diag-theme="light"]) .text-green-600,.diag:not([data-diag-theme="light"]) .text-green-700{color:#4fe0b0}
  .diag:not([data-diag-theme="light"]) .text-rose-500,.diag:not([data-diag-theme="light"]) .text-rose-600,.diag:not([data-diag-theme="light"]) .text-rose-700,.diag:not([data-diag-theme="light"]) .text-red-500,.diag:not([data-diag-theme="light"]) .text-red-600,.diag:not([data-diag-theme="light"]) .text-red-700{color:#ff9db1}
  .diag:not([data-diag-theme="light"]) .text-amber-500,.diag:not([data-diag-theme="light"]) .text-amber-600,.diag:not([data-diag-theme="light"]) .text-amber-700,.diag:not([data-diag-theme="light"]) .text-amber-800,.diag:not([data-diag-theme="light"]) .text-orange-600,.diag:not([data-diag-theme="light"]) .text-orange-700{color:#ffcf87}
  .diag:not([data-diag-theme="light"]) .text-violet-600,.diag:not([data-diag-theme="light"]) .text-violet-700,.diag:not([data-diag-theme="light"]) .text-purple-600,.diag:not([data-diag-theme="light"]) .text-purple-700{color:#c4b5fd}
  .diag:not([data-diag-theme="light"]) .border-slate-50,.diag:not([data-diag-theme="light"]) .border-slate-100,.diag:not([data-diag-theme="light"]) .border-slate-200,.diag:not([data-diag-theme="light"]) .border-slate-300,.diag:not([data-diag-theme="light"]) .border-blue-100,.diag:not([data-diag-theme="light"]) .border-blue-200,.diag:not([data-diag-theme="light"]) .border-rose-100,.diag:not([data-diag-theme="light"]) .border-rose-200,.diag:not([data-diag-theme="light"]) .border-emerald-100,.diag:not([data-diag-theme="light"]) .border-amber-100,.diag:not([data-diag-theme="light"]) .border-white{border-color:#1e3d59}
  .diag:not([data-diag-theme="light"]) [class*="divide-slate"]>*{border-color:#1e3d59}
  .diag:not([data-diag-theme="light"]) .ring-white{--tw-ring-color:#0d2438}
  .diag:not([data-diag-theme="light"]) .ring-blue-100{--tw-ring-color:#1e3d59}
  .diag:not([data-diag-theme="light"]) input:not([type=checkbox]):not([type=radio]):not([type=file]),.diag:not([data-diag-theme="light"]) select,.diag:not([data-diag-theme="light"]) textarea{background-color:#0a2036;color:#f2f8fc;border-color:#2a4d6e}
  .diag:not([data-diag-theme="light"]) input::placeholder,.diag:not([data-diag-theme="light"]) textarea::placeholder{color:#8fabbf}
  .diag:not([data-diag-theme="light"]) input:-webkit-autofill,.diag:not([data-diag-theme="light"]) select:-webkit-autofill,.diag:not([data-diag-theme="light"]) textarea:-webkit-autofill{-webkit-box-shadow:0 0 0 60px #0a2036 inset;-webkit-text-fill-color:#f2f8fc}
  .diag:not([data-diag-theme="light"]) option{background-color:#0d2438;color:#f2f8fc}
  .diag:not([data-diag-theme="light"]) table thead th{color:#c7d9e8}
  .diag:not([data-diag-theme="light"]) .diag-bottomnav{background:rgba(10,31,51,.97)}
  .diag:not([data-diag-theme="light"]) .diag-drawer{background:linear-gradient(180deg,#0d2438,#0a2036 55%,#0b2b2e)}
  .diag:not([data-diag-theme="light"]) header img[alt="Tshastho"],.diag:not([data-diag-theme="light"]) .diag-drawer img[alt="Tshastho"]{background:#fff;border-radius:12px;padding:4px 8px}
  /* print/document sheet screen-eo kagoj sada thakbe, print ekdom same */
  .diag:not([data-diag-theme="light"]) .diag-print-page{color:#0d2a43}
  .diag:not([data-diag-theme="light"]) .diag-print-page .bg-white{background-color:#fff}
  .diag:not([data-diag-theme="light"]) .diag-print-page .bg-slate-50{background-color:#f8fafc}
  .diag:not([data-diag-theme="light"]) .diag-print-page .bg-slate-100{background-color:#f1f5f9}
  .diag:not([data-diag-theme="light"]) .diag-print-page .text-slate-900,.diag:not([data-diag-theme="light"]) .diag-print-page .text-slate-800,.diag:not([data-diag-theme="light"]) .diag-print-page .text-slate-700{color:#0f172a}
  .diag:not([data-diag-theme="light"]) .diag-print-page .text-slate-600{color:#475569}
  .diag:not([data-diag-theme="light"]) .diag-print-page .text-slate-500{color:#47617a}
  .diag:not([data-diag-theme="light"]) .diag-print-page .text-slate-400{color:#5a7186}
  .diag:not([data-diag-theme="light"]) .diag-print-page input,.diag:not([data-diag-theme="light"]) .diag-print-page select,.diag:not([data-diag-theme="light"]) .diag-print-page textarea{background-color:#fff;color:#0d2a43}
}

/* v7: bottom nav kokhono dhaka porbe na — Next dev indicator (black N) ar Tee
   floating button nav-er upore uthbe, nav sobar upore thakbe */
@media (max-width:899px){
  body:has(.diag) nextjs-portal{transform:translateY(-96px)!important}
  .diag .diag-bottomnav{z-index:9990!important}
}

/* ===== Contrast guard v8: sob page/form lekha sposto, light+dark =====
   PC/browser dark mode-e sada lekha halka bg-te hariye jeto (reception
   referred-doctor search, import page) — ekhon duita mode-ei jor kore thik. */
.diag{color:#0d2a43}
.diag h1,.diag h2,.diag h3,.diag h4,.diag label,.diag li{color:#0b2740}
.diag .text-white h1,.diag .text-white h2,.diag .text-white h3,.diag .text-white p,.diag .text-white label,.diag .text-white li{color:#fff}
.diag input:not([type=checkbox]):not([type=radio]):not([type=file]):not([type=hidden]),.diag select,.diag textarea{color:#0d2a43!important;background-color:#fff!important;-webkit-text-fill-color:#0d2a43;caret-color:#0672ca}
.diag input::placeholder,.diag textarea::placeholder{color:#5a7186!important;opacity:1;-webkit-text-fill-color:#5a7186}
.diag option{background-color:#fff;color:#0d2a43}
.diag input:-webkit-autofill,.diag select:-webkit-autofill,.diag textarea:-webkit-autofill{-webkit-box-shadow:0 0 0 60px #fff inset!important;-webkit-text-fill-color:#0d2a43!important}
@media screen and (prefers-color-scheme:dark){
  .diag:not([data-diag-theme="light"]){color:#eaf4fb}
  .diag:not([data-diag-theme="light"]) h1,.diag:not([data-diag-theme="light"]) h2,.diag:not([data-diag-theme="light"]) h3,.diag:not([data-diag-theme="light"]) h4,.diag:not([data-diag-theme="light"]) label,.diag:not([data-diag-theme="light"]) li{color:#f2f8fc}
  .diag:not([data-diag-theme="light"]) input:not([type=checkbox]):not([type=radio]):not([type=file]):not([type=hidden]),.diag:not([data-diag-theme="light"]) select,.diag:not([data-diag-theme="light"]) textarea{color:#f2f8fc!important;background-color:#0a2036!important;-webkit-text-fill-color:#f2f8fc;caret-color:#47c799}
  .diag:not([data-diag-theme="light"]) input::placeholder,.diag:not([data-diag-theme="light"]) textarea::placeholder{color:#9db8cc!important;-webkit-text-fill-color:#9db8cc}
  .diag:not([data-diag-theme="light"]) option{background-color:#0d2438;color:#f2f8fc}
  .diag:not([data-diag-theme="light"]) input:-webkit-autofill,.diag:not([data-diag-theme="light"]) select:-webkit-autofill,.diag:not([data-diag-theme="light"]) textarea:-webkit-autofill{-webkit-box-shadow:0 0 0 60px #0a2036 inset!important;-webkit-text-fill-color:#f2f8fc!important}
  .diag:not([data-diag-theme="light"]) .diag-print-page input,.diag:not([data-diag-theme="light"]) .diag-print-page select,.diag:not([data-diag-theme="light"]) .diag-print-page textarea{color:#0d2a43!important;background-color:#fff!important;-webkit-text-fill-color:#0d2a43}
  .diag:not([data-diag-theme="light"]) .diag-print-page h1,.diag:not([data-diag-theme="light"]) .diag-print-page h2,.diag:not([data-diag-theme="light"]) .diag-print-page h3,.diag:not([data-diag-theme="light"]) .diag-print-page label,.diag:not([data-diag-theme="light"]) .diag-print-page li{color:#0b2740}
}
@media print{
  .diag h1,.diag h2,.diag h3,.diag h4,.diag label,.diag li{color:#0b2740}
  .diag input,.diag select,.diag textarea{color:#0d2a43!important;background-color:#fff!important;-webkit-text-fill-color:#0d2a43}
}
@media print{
  .diag{color-scheme:light;background:#fff!important;background-image:none!important;color:#0d2a43}
}

/* v11 A-Z: sob page/form sposto */
.diag p,.diag span,.diag td,.diag th,.diag div{--x:1}
.diag .text-slate-300{color:#64748b}
.diag .text-slate-400{color:#526b82}
.diag button:disabled{opacity:.75!important;color:#334155}
.diag .text-white\/60,.diag .text-white\/70,.diag .text-white\/80{color:#fff}
.diag table td,.diag table th{color:inherit}
.diag .opacity-50{opacity:.78}
@media screen and (prefers-color-scheme:dark){
 .diag:not([data-diag-theme="light"]) .text-slate-300{color:#b9cede}
 .diag:not([data-diag-theme="light"]) button:disabled{color:#c7d9e8}
 .diag:not([data-diag-theme="light"]) .diag-print-page .text-slate-300{color:#64748b}
 .diag:not([data-diag-theme="light"]) .diag-print-page button:disabled{color:#334155}
}
/* v12: sidebar/drawer/bottomnav + form sposto, jhapsha na */
.diag aside a,.diag .diag-drawer a{font-weight:700}
.diag .text-slate-400{color:#4c647c}
.diag .placeholder\:text-slate-400::placeholder{color:#5a7186;opacity:1}
.diag input:disabled,.diag select:disabled,.diag textarea:disabled{opacity:.85;color:#334155!important;-webkit-text-fill-color:#334155}
@media screen and (prefers-color-scheme:dark){
 .diag:not([data-diag-theme="light"]) .text-slate-400{color:#a9c0d4}
 .diag:not([data-diag-theme="light"]) input:disabled,.diag:not([data-diag-theme="light"]) select:disabled,.diag:not([data-diag-theme="light"]) textarea:disabled{color:#c7d9e8!important;-webkit-text-fill-color:#c7d9e8}
 .diag:not([data-diag-theme="light"]) .diag-print-page .text-slate-400{color:#4c647c}
}

/* v14: SOB box-er lekha sposto-clear, dark+light — jhapsha ekdom na */
.diag input:not([type=checkbox]):not([type=radio]):not([type=file]):not([type=hidden]),
.diag select,.diag textarea{font-size:15.5px!important;font-weight:650!important;line-height:1.45;
  border:1.5px solid #9db8cc!important;border-radius:12px;min-height:46px}
.diag label{font-size:14px!important;font-weight:800!important}
.diag input::placeholder,.diag textarea::placeholder{font-weight:600!important}
.diag button{font-weight:800}
.diag button:disabled{opacity:.8!important}
.diag .text-slate-400,.diag .text-slate-500{font-weight:650}
.diag table td,.diag table th{font-size:14px}
@media screen and (prefers-color-scheme:dark){
 .diag:not([data-diag-theme="light"]) input:not([type=checkbox]):not([type=radio]):not([type=file]):not([type=hidden]),
 .diag:not([data-diag-theme="light"]) select,.diag:not([data-diag-theme="light"]) textarea{border-color:#3d6a8f!important}
 .diag:not([data-diag-theme="light"]) .diag-print-page input,.diag:not([data-diag-theme="light"]) .diag-print-page select,.diag:not([data-diag-theme="light"]) .diag-print-page textarea{border-color:#9db8cc!important}
}
@media print{
 .diag input,.diag select,.diag textarea{border-color:#9db8cc!important}
}
/* v18: in-app Dark/Light toggle (header) — OS jai hok, nijer pochondo */

  .diag[data-diag-theme="dark"]{color-scheme:dark;--d-ink:#f2f8fc;--d-muted:#a9c0d4;--d-surface:#0d2438;--d-line:#1e3d59;
    background-color:#071826!important;color:#eaf4fb;
    background-image:radial-gradient(60% 45% at 12% 0%,rgba(6,114,202,.28) 0%,transparent 60%),radial-gradient(50% 40% at 92% 8%,rgba(32,184,132,.20) 0%,transparent 60%)!important}
  .diag[data-diag-theme="dark"] .bg-white,.diag[data-diag-theme="dark"] .bg-white\/85,.diag[data-diag-theme="dark"] .bg-white\/90,.diag[data-diag-theme="dark"] .bg-white\/95{background-color:#0d2438}
  .diag[data-diag-theme="dark"] .bg-slate-50{background-color:#0a1f33}
  .diag[data-diag-theme="dark"] .bg-slate-100{background-color:#122c44}
  .diag[data-diag-theme="dark"] .bg-slate-200{background-color:#1a3a56}
  .diag[data-diag-theme="dark"] .bg-slate-900{background-color:#0d2438}
  .diag[data-diag-theme="dark"] .bg-blue-50,.diag[data-diag-theme="dark"] .bg-sky-50,.diag[data-diag-theme="dark"] .bg-cyan-50,.diag[data-diag-theme="dark"] .bg-teal-50,.diag[data-diag-theme="dark"] .bg-emerald-50,.diag[data-diag-theme="dark"] .bg-green-50{background-color:#0c2f3a}
  .diag[data-diag-theme="dark"] .bg-blue-100,.diag[data-diag-theme="dark"] .bg-sky-100,.diag[data-diag-theme="dark"] .bg-cyan-100,.diag[data-diag-theme="dark"] .bg-teal-100,.diag[data-diag-theme="dark"] .bg-emerald-100,.diag[data-diag-theme="dark"] .bg-green-100{background-color:#11404a}
  .diag[data-diag-theme="dark"] .bg-rose-50,.diag[data-diag-theme="dark"] .bg-red-50,.diag[data-diag-theme="dark"] .bg-pink-50{background-color:#3a1622}
  .diag[data-diag-theme="dark"] .bg-rose-100,.diag[data-diag-theme="dark"] .bg-red-100{background-color:#4a1c2c}
  .diag[data-diag-theme="dark"] .bg-amber-50,.diag[data-diag-theme="dark"] .bg-orange-50,.diag[data-diag-theme="dark"] .bg-yellow-50{background-color:#3a2a10}
  .diag[data-diag-theme="dark"] .bg-amber-100,.diag[data-diag-theme="dark"] .bg-orange-100{background-color:#4a3614}
  .diag[data-diag-theme="dark"] .bg-violet-50,.diag[data-diag-theme="dark"] .bg-purple-50,.diag[data-diag-theme="dark"] .bg-indigo-50{background-color:#271a44}
  .diag[data-diag-theme="dark"] .bg-violet-100,.diag[data-diag-theme="dark"] .bg-purple-100{background-color:#322257}
  .diag[data-diag-theme="dark"] .from-white,.diag[data-diag-theme="dark"] .from-blue-50,.diag[data-diag-theme="dark"] .from-emerald-50,.diag[data-diag-theme="dark"] .from-rose-50,.diag[data-diag-theme="dark"] .from-amber-50,.diag[data-diag-theme="dark"] .from-slate-50,.diag[data-diag-theme="dark"] .from-violet-50,.diag[data-diag-theme="dark"] .from-sky-50,.diag[data-diag-theme="dark"] .from-teal-50{--tw-gradient-from:#102b44 var(--tw-gradient-from-position);--tw-gradient-to:rgba(16,43,68,0) var(--tw-gradient-to-position);--tw-gradient-stops:var(--tw-gradient-from),var(--tw-gradient-to)}
  .diag[data-diag-theme="dark"] .via-blue-50\/60{--tw-gradient-stops:var(--tw-gradient-from),#0e2a42 var(--tw-gradient-via-position),var(--tw-gradient-to)}
  .diag[data-diag-theme="dark"] .to-white,.diag[data-diag-theme="dark"] .to-sky-50,.diag[data-diag-theme="dark"] .to-teal-50{--tw-gradient-to:#0d2438 var(--tw-gradient-to-position)}
  .diag[data-diag-theme="dark"] .text-slate-900,.diag[data-diag-theme="dark"] .text-slate-800,.diag[data-diag-theme="dark"] .text-slate-700{color:#f2f8fc}
  .diag[data-diag-theme="dark"] .text-slate-600{color:#c7d9e8}
  .diag[data-diag-theme="dark"] .text-slate-500{color:#a9c0d4}
  .diag[data-diag-theme="dark"] .text-slate-400{color:#93aec4}
  .diag[data-diag-theme="dark"] .text-slate-300{color:#b9cede}
  .diag[data-diag-theme="dark"] .text-blue-600,.diag[data-diag-theme="dark"] .text-blue-700,.diag[data-diag-theme="dark"] .text-blue-800,.diag[data-diag-theme="dark"] .text-sky-600,.diag[data-diag-theme="dark"] .text-sky-700{color:#7cc4ff}
  .diag[data-diag-theme="dark"] .text-cyan-600,.diag[data-diag-theme="dark"] .text-cyan-700,.diag[data-diag-theme="dark"] .text-cyan-800{color:#67e8f9}
  .diag[data-diag-theme="dark"] .text-teal-600,.diag[data-diag-theme="dark"] .text-teal-700,.diag[data-diag-theme="dark"] .text-teal-800,.diag[data-diag-theme="dark"] .text-emerald-600,.diag[data-diag-theme="dark"] .text-emerald-700,.diag[data-diag-theme="dark"] .text-emerald-800,.diag[data-diag-theme="dark"] .text-green-600,.diag[data-diag-theme="dark"] .text-green-700{color:#4fe0b0}
  .diag[data-diag-theme="dark"] .text-rose-500,.diag[data-diag-theme="dark"] .text-rose-600,.diag[data-diag-theme="dark"] .text-rose-700,.diag[data-diag-theme="dark"] .text-red-500,.diag[data-diag-theme="dark"] .text-red-600,.diag[data-diag-theme="dark"] .text-red-700{color:#ff9db1}
  .diag[data-diag-theme="dark"] .text-amber-500,.diag[data-diag-theme="dark"] .text-amber-600,.diag[data-diag-theme="dark"] .text-amber-700,.diag[data-diag-theme="dark"] .text-amber-800,.diag[data-diag-theme="dark"] .text-orange-600,.diag[data-diag-theme="dark"] .text-orange-700{color:#ffcf87}
  .diag[data-diag-theme="dark"] .text-violet-600,.diag[data-diag-theme="dark"] .text-violet-700,.diag[data-diag-theme="dark"] .text-purple-600,.diag[data-diag-theme="dark"] .text-purple-700{color:#c4b5fd}
  .diag[data-diag-theme="dark"] .border-slate-50,.diag[data-diag-theme="dark"] .border-slate-100,.diag[data-diag-theme="dark"] .border-slate-200,.diag[data-diag-theme="dark"] .border-slate-300,.diag[data-diag-theme="dark"] .border-blue-100,.diag[data-diag-theme="dark"] .border-blue-200,.diag[data-diag-theme="dark"] .border-rose-100,.diag[data-diag-theme="dark"] .border-rose-200,.diag[data-diag-theme="dark"] .border-emerald-100,.diag[data-diag-theme="dark"] .border-amber-100,.diag[data-diag-theme="dark"] .border-white{border-color:#1e3d59}
  .diag[data-diag-theme="dark"] [class*="divide-slate"]>*{border-color:#1e3d59}
  .diag[data-diag-theme="dark"] .ring-white{--tw-ring-color:#0d2438}
  .diag[data-diag-theme="dark"] .ring-blue-100{--tw-ring-color:#1e3d59}
  .diag[data-diag-theme="dark"] input:not([type=checkbox]):not([type=radio]):not([type=file]),.diag[data-diag-theme="dark"] select,.diag[data-diag-theme="dark"] textarea{background-color:#0a2036;color:#f2f8fc;border-color:#2a4d6e}
  .diag[data-diag-theme="dark"] input::placeholder,.diag[data-diag-theme="dark"] textarea::placeholder{color:#8fabbf}
  .diag[data-diag-theme="dark"] input:-webkit-autofill,.diag[data-diag-theme="dark"] select:-webkit-autofill,.diag[data-diag-theme="dark"] textarea:-webkit-autofill{-webkit-box-shadow:0 0 0 60px #0a2036 inset;-webkit-text-fill-color:#f2f8fc}
  .diag[data-diag-theme="dark"] option{background-color:#0d2438;color:#f2f8fc}
  .diag[data-diag-theme="dark"] table thead th{color:#c7d9e8}
  .diag[data-diag-theme="dark"] .diag-bottomnav{background:rgba(10,31,51,.97)}
  .diag[data-diag-theme="dark"] .diag-drawer{background:linear-gradient(180deg,#0d2438,#0a2036 55%,#0b2b2e)}
  .diag[data-diag-theme="dark"] header img[alt="Tshastho"],.diag[data-diag-theme="dark"] .diag-drawer img[alt="Tshastho"]{background:#fff;border-radius:12px;padding:4px 8px}
  /* print/document sheet screen-eo kagoj sada thakbe, print ekdom same */
  .diag[data-diag-theme="dark"] .diag-print-page{color:#0d2a43}
  .diag[data-diag-theme="dark"] .diag-print-page .bg-white{background-color:#fff}
  .diag[data-diag-theme="dark"] .diag-print-page .bg-slate-50{background-color:#f8fafc}
  .diag[data-diag-theme="dark"] .diag-print-page .bg-slate-100{background-color:#f1f5f9}
  .diag[data-diag-theme="dark"] .diag-print-page .text-slate-900,.diag[data-diag-theme="dark"] .diag-print-page .text-slate-800,.diag[data-diag-theme="dark"] .diag-print-page .text-slate-700{color:#0f172a}
  .diag[data-diag-theme="dark"] .diag-print-page .text-slate-600{color:#475569}
  .diag[data-diag-theme="dark"] .diag-print-page .text-slate-500{color:#47617a}
  .diag[data-diag-theme="dark"] .diag-print-page .text-slate-400{color:#5a7186}
  .diag[data-diag-theme="dark"] .diag-print-page input,.diag[data-diag-theme="dark"] .diag-print-page select,.diag[data-diag-theme="dark"] .diag-print-page textarea{background-color:#fff;color:#0d2a43}


  .diag[data-diag-theme="dark"]{color:#eaf4fb}
  .diag[data-diag-theme="dark"] h1,.diag[data-diag-theme="dark"] h2,.diag[data-diag-theme="dark"] h3,.diag[data-diag-theme="dark"] h4,.diag[data-diag-theme="dark"] label,.diag[data-diag-theme="dark"] li{color:#f2f8fc}
  .diag[data-diag-theme="dark"] input:not([type=checkbox]):not([type=radio]):not([type=file]):not([type=hidden]),.diag[data-diag-theme="dark"] select,.diag[data-diag-theme="dark"] textarea{color:#f2f8fc!important;background-color:#0a2036!important;-webkit-text-fill-color:#f2f8fc;caret-color:#47c799}
  .diag[data-diag-theme="dark"] input::placeholder,.diag[data-diag-theme="dark"] textarea::placeholder{color:#9db8cc!important;-webkit-text-fill-color:#9db8cc}
  .diag[data-diag-theme="dark"] option{background-color:#0d2438;color:#f2f8fc}
  .diag[data-diag-theme="dark"] input:-webkit-autofill,.diag[data-diag-theme="dark"] select:-webkit-autofill,.diag[data-diag-theme="dark"] textarea:-webkit-autofill{-webkit-box-shadow:0 0 0 60px #0a2036 inset!important;-webkit-text-fill-color:#f2f8fc!important}
  .diag[data-diag-theme="dark"] .diag-print-page input,.diag[data-diag-theme="dark"] .diag-print-page select,.diag[data-diag-theme="dark"] .diag-print-page textarea{color:#0d2a43!important;background-color:#fff!important;-webkit-text-fill-color:#0d2a43}
  .diag[data-diag-theme="dark"] .diag-print-page h1,.diag[data-diag-theme="dark"] .diag-print-page h2,.diag[data-diag-theme="dark"] .diag-print-page h3,.diag[data-diag-theme="dark"] .diag-print-page label,.diag[data-diag-theme="dark"] .diag-print-page li{color:#0b2740}


 .diag[data-diag-theme="dark"] .text-slate-300{color:#b9cede}
 .diag[data-diag-theme="dark"] button:disabled{color:#c7d9e8}
 .diag[data-diag-theme="dark"] .diag-print-page .text-slate-300{color:#64748b}
 .diag[data-diag-theme="dark"] .diag-print-page button:disabled{color:#334155}


 .diag[data-diag-theme="dark"] .text-slate-400{color:#a9c0d4}
 .diag[data-diag-theme="dark"] input:disabled,.diag[data-diag-theme="dark"] select:disabled,.diag[data-diag-theme="dark"] textarea:disabled{color:#c7d9e8!important;-webkit-text-fill-color:#c7d9e8}
 .diag[data-diag-theme="dark"] .diag-print-page .text-slate-400{color:#4c647c}


 .diag[data-diag-theme="dark"] input:not([type=checkbox]):not([type=radio]):not([type=file]):not([type=hidden]),
 .diag[data-diag-theme="dark"] select,.diag[data-diag-theme="dark"] textarea{border-color:#3d6a8f!important}
 .diag[data-diag-theme="dark"] .diag-print-page input,.diag[data-diag-theme="dark"] .diag-print-page select,.diag[data-diag-theme="dark"] .diag-print-page textarea{border-color:#9db8cc!important}


.diag[data-diag-theme="light"]{color-scheme:light;background-color:#f8fafc;color:#0d2a43}
@media print{.diag[data-diag-theme="dark"]{color-scheme:light;background:#fff!important;background-image:none!important;color:#0d2a43}
.diag[data-diag-theme="dark"] .bg-white{background-color:#fff}.diag[data-diag-theme="dark"] .text-slate-900,.diag[data-diag-theme="dark"] .text-slate-800,.diag[data-diag-theme="dark"] .text-slate-700{color:#0f172a}}

/* ===== v19 LAST: dark sob card/text sposto + light sposto ===== */
@media screen{
 .diag .bg-white,.diag .bg-slate-50,.diag .bg-gray-50,.diag .bg-gray-100{color:#0d2a43}
 .diag .text-black,.diag .text-gray-900,.diag .text-gray-800,.diag .text-gray-700{color:#0d2a43}
 .diag .text-gray-600,.diag .text-gray-500{color:#3d5a73}
 .diag .text-gray-400{color:#526b82}
}
@media screen and (prefers-color-scheme:dark){
 .diag:not([data-diag-theme="light"]) .bg-white,.diag:not([data-diag-theme="light"]) .bg-white\/60,.diag:not([data-diag-theme="light"]) .bg-white\/70,.diag:not([data-diag-theme="light"]) .bg-white\/80,.diag:not([data-diag-theme="light"]) .bg-gray-50,.diag:not([data-diag-theme="light"]) .bg-gray-100,.diag:not([data-diag-theme="light"]) .bg-gray-200,.diag:not([data-diag-theme="light"]) .bg-slate-300{background-color:#102b44!important;color:#f2f8fc!important}
 .diag:not([data-diag-theme="light"]) .text-black,.diag:not([data-diag-theme="light"]) .text-gray-900,.diag:not([data-diag-theme="light"]) .text-gray-800,.diag:not([data-diag-theme="light"]) .text-gray-700,.diag:not([data-diag-theme="light"]) .text-blue-900,.diag:not([data-diag-theme="light"]) .text-teal-900,.diag:not([data-diag-theme="light"]) .text-emerald-900{color:#f2f8fc!important}
 .diag:not([data-diag-theme="light"]) .text-gray-600,.diag:not([data-diag-theme="light"]) .text-gray-500{color:#b9cede!important}
 .diag:not([data-diag-theme="light"]) .text-gray-400{color:#a9c0d4!important}
 .diag:not([data-diag-theme="light"]) .border-gray-100,.diag:not([data-diag-theme="light"]) .border-gray-200,.diag:not([data-diag-theme="light"]) .border-gray-300{border-color:#244763!important}
 .diag:not([data-diag-theme="light"]) .from-gray-50,.diag:not([data-diag-theme="light"]) .from-slate-100,.diag:not([data-diag-theme="light"]) .from-blue-100,.diag:not([data-diag-theme="light"]) .from-emerald-100,.diag:not([data-diag-theme="light"]) .from-teal-100{--tw-gradient-from:#102b44 var(--tw-gradient-from-position);--tw-gradient-to:rgba(16,43,68,0) var(--tw-gradient-to-position);--tw-gradient-stops:var(--tw-gradient-from),var(--tw-gradient-to)}
 .diag:not([data-diag-theme="light"]) .to-gray-50,.diag:not([data-diag-theme="light"]) .to-slate-50,.diag:not([data-diag-theme="light"]) .to-slate-100,.diag:not([data-diag-theme="light"]) .to-blue-50,.diag:not([data-diag-theme="light"]) .to-emerald-50,.diag:not([data-diag-theme="light"]) .to-teal-50{--tw-gradient-to:#0d2438 var(--tw-gradient-to-position)}
 .diag:not([data-diag-theme="light"]) .text-white,.diag:not([data-diag-theme="light"]) .text-white *{color:#fff!important}
 .diag:not([data-diag-theme="light"]) .diag-print-page,.diag:not([data-diag-theme="light"]) .diag-print-page *{color:#0d2a43}
 .diag:not([data-diag-theme="light"]) .diag-print-page .bg-white{background-color:#fff!important}
}
.diag[data-diag-theme="dark"] .bg-white,.diag[data-diag-theme="dark"] .bg-white\/60,.diag[data-diag-theme="dark"] .bg-white\/70,.diag[data-diag-theme="dark"] .bg-white\/80,.diag[data-diag-theme="dark"] .bg-gray-50,.diag[data-diag-theme="dark"] .bg-gray-100,.diag[data-diag-theme="dark"] .bg-gray-200,.diag[data-diag-theme="dark"] .bg-slate-300{background-color:#102b44!important;color:#f2f8fc!important}
.diag[data-diag-theme="dark"] .text-black,.diag[data-diag-theme="dark"] .text-gray-900,.diag[data-diag-theme="dark"] .text-gray-800,.diag[data-diag-theme="dark"] .text-gray-700,.diag[data-diag-theme="dark"] .text-blue-900,.diag[data-diag-theme="dark"] .text-teal-900,.diag[data-diag-theme="dark"] .text-emerald-900{color:#f2f8fc!important}
.diag[data-diag-theme="dark"] .text-gray-600,.diag[data-diag-theme="dark"] .text-gray-500{color:#b9cede!important}
.diag[data-diag-theme="dark"] .text-gray-400{color:#a9c0d4!important}
.diag[data-diag-theme="dark"] .border-gray-100,.diag[data-diag-theme="dark"] .border-gray-200,.diag[data-diag-theme="dark"] .border-gray-300{border-color:#244763!important}
.diag[data-diag-theme="dark"] .from-gray-50,.diag[data-diag-theme="dark"] .from-slate-100,.diag[data-diag-theme="dark"] .from-blue-100,.diag[data-diag-theme="dark"] .from-emerald-100,.diag[data-diag-theme="dark"] .from-teal-100{--tw-gradient-from:#102b44 var(--tw-gradient-from-position);--tw-gradient-to:rgba(16,43,68,0) var(--tw-gradient-to-position);--tw-gradient-stops:var(--tw-gradient-from),var(--tw-gradient-to)}
.diag[data-diag-theme="dark"] .to-gray-50,.diag[data-diag-theme="dark"] .to-slate-50,.diag[data-diag-theme="dark"] .to-slate-100,.diag[data-diag-theme="dark"] .to-blue-50,.diag[data-diag-theme="dark"] .to-emerald-50,.diag[data-diag-theme="dark"] .to-teal-50{--tw-gradient-to:#0d2438 var(--tw-gradient-to-position)}
.diag[data-diag-theme="dark"] .text-white,.diag[data-diag-theme="dark"] .text-white *{color:#fff!important}
.diag[data-diag-theme="dark"] .diag-print-page,.diag[data-diag-theme="dark"] .diag-print-page *{color:#0d2a43}
.diag[data-diag-theme="dark"] .diag-print-page .bg-white{background-color:#fff!important}
@media print{.diag .bg-white{background-color:#fff!important;color:#0d2a43!important}.diag .text-white,.diag .text-white *{color:#fff!important}}

/* ===== v20 FINAL dark/loading: sob card gadho, sada lekha, jhapsha na =====
   Ager guard-e sudhu nirdishto class chilo; arbitrary/inline/header/modal
   card sada theke jeto, lekha sada hoye hariye jeto. Ekhon substring +
   inline-style + header/modal/table/chip sob dhora. Print kagoj sada. */
@media screen{
 .diag[data-diag-theme="dark"],.diag:not([data-diag-theme="light"]){--v20-card:#102b44;--v20-card2:#0d2438;--v20-ink:#f2f8fc;--v20-muted:#c7d9e8;--v20-line:#2a4d6e}
}
@media screen and (prefers-color-scheme:dark){
 .diag:not([data-diag-theme="light"]) header,
 .diag:not([data-diag-theme="light"]) [class*="bg-white"],
 .diag:not([data-diag-theme="light"]) [class*="bg-slate-50"],.diag:not([data-diag-theme="light"]) [class*="bg-slate-100"],.diag:not([data-diag-theme="light"]) [class*="bg-slate-200"],
 .diag:not([data-diag-theme="light"]) [class*="bg-gray-50"],.diag:not([data-diag-theme="light"]) [class*="bg-gray-100"],.diag:not([data-diag-theme="light"]) [class*="bg-gray-200"],
 .diag:not([data-diag-theme="light"]) [class*="-50"],.diag:not([data-diag-theme="light"]) [class*="-100"],
 .diag:not([data-diag-theme="light"]) [class*="bg-[#f"],.diag:not([data-diag-theme="light"]) [class*="bg-[#F"],.diag:not([data-diag-theme="light"]) [class*="bg-[#e"],.diag:not([data-diag-theme="light"]) [class*="bg-[#E"],.diag:not([data-diag-theme="light"]) [class*="bg-[#d"],.diag:not([data-diag-theme="light"]) [class*="bg-[#D"],
 .diag:not([data-diag-theme="light"]) [style*="background:#fff"],.diag:not([data-diag-theme="light"]) [style*="background: #fff"],.diag:not([data-diag-theme="light"]) [style*="background-color:#fff"],.diag:not([data-diag-theme="light"]) [style*="background-color: #fff"],.diag:not([data-diag-theme="light"]) [style*="background:white"],.diag:not([data-diag-theme="light"]) [style*="background: white"],.diag:not([data-diag-theme="light"]) [style*="rgb(255, 255, 255)"],.diag:not([data-diag-theme="light"]) [style*="rgb(255,255,255)"]
 {background-color:#102b44!important;background-image:none!important;color:#f2f8fc!important;border-color:#2a4d6e!important}
 .diag:not([data-diag-theme="light"]) :where(h1,h2,h3,h4,h5,h6,p,span,div,li,label,td,th,strong,small,a,button){color:#f2f8fc!important}
 .diag:not([data-diag-theme="light"]) :where(.text-slate-400,.text-slate-500,.text-gray-400,.text-gray-500){color:#c7d9e8!important}
 .diag:not([data-diag-theme="light"]) svg text{fill:#f2f8fc!important}
 .diag:not([data-diag-theme="light"]) .diag-print-page,.diag:not([data-diag-theme="light"]) .diag-print-page :where(h1,h2,h3,p,span,div,li,label,td,th,strong,small){color:#0d2a43!important}
 .diag:not([data-diag-theme="light"]) .diag-print-page [class*="bg-white"]{background-color:#fff!important}
}
.diag[data-diag-theme="dark"] header,
.diag[data-diag-theme="dark"] [class*="bg-white"],
.diag[data-diag-theme="dark"] [class*="bg-slate-50"],.diag[data-diag-theme="dark"] [class*="bg-slate-100"],.diag[data-diag-theme="dark"] [class*="bg-slate-200"],
.diag[data-diag-theme="dark"] [class*="bg-gray-50"],.diag[data-diag-theme="dark"] [class*="bg-gray-100"],.diag[data-diag-theme="dark"] [class*="bg-gray-200"],
.diag[data-diag-theme="dark"] [class*="-50"],.diag[data-diag-theme="dark"] [class*="-100"],
.diag[data-diag-theme="dark"] [class*="bg-[#f"],.diag[data-diag-theme="dark"] [class*="bg-[#F"],.diag[data-diag-theme="dark"] [class*="bg-[#e"],.diag[data-diag-theme="dark"] [class*="bg-[#E"],.diag[data-diag-theme="dark"] [class*="bg-[#d"],.diag[data-diag-theme="dark"] [class*="bg-[#D"],
.diag[data-diag-theme="dark"] [style*="background:#fff"],.diag[data-diag-theme="dark"] [style*="background: #fff"],.diag[data-diag-theme="dark"] [style*="background-color:#fff"],.diag[data-diag-theme="dark"] [style*="background-color: #fff"],.diag[data-diag-theme="dark"] [style*="background:white"],.diag[data-diag-theme="dark"] [style*="background: white"],.diag[data-diag-theme="dark"] [style*="rgb(255, 255, 255)"],.diag[data-diag-theme="dark"] [style*="rgb(255,255,255)"]
{background-color:#102b44!important;background-image:none!important;color:#f2f8fc!important;border-color:#2a4d6e!important}
.diag[data-diag-theme="dark"] :where(h1,h2,h3,h4,h5,h6,p,span,div,li,label,td,th,strong,small,a,button){color:#f2f8fc!important}
.diag[data-diag-theme="dark"] :where(.text-slate-400,.text-slate-500,.text-gray-400,.text-gray-500){color:#c7d9e8!important}
.diag[data-diag-theme="dark"] svg text{fill:#f2f8fc!important}
.diag[data-diag-theme="dark"] .diag-print-page,.diag[data-diag-theme="dark"] .diag-print-page :where(h1,h2,h3,p,span,div,li,label,td,th,strong,small){color:#0d2a43!important}
.diag[data-diag-theme="dark"] .diag-print-page [class*="bg-white"]{background-color:#fff!important}
/* loading lekha duita mode-ei boro sposto */
.diag .diag-loading-note{display:flex;align-items:center;gap:10px;font-size:16px;font-weight:900;color:#0d2a43}
@media screen and (prefers-color-scheme:dark){.diag:not([data-diag-theme="light"]) .diag-loading-note{color:#f2f8fc!important}}
.diag[data-diag-theme="dark"] .diag-loading-note{color:#f2f8fc!important}
@media print{.diag .diag-loading-note{color:#0d2a43!important}}

`;

export default function DiagnosticLayout({ children }: { children: React.ReactNode }) {
  return (
    <div
      className="diag min-h-screen bg-slate-50"
      style={{
        backgroundImage:
          "radial-gradient(60% 45% at 12% 0%, #dbeafe 0%, transparent 60%), radial-gradient(50% 40% at 92% 8%, #ccfbf1 0%, transparent 60%)",
      }}
    >
      <style>{THEME}</style>
      <script dangerouslySetInnerHTML={{ __html: "try{var t=localStorage.getItem('diag-theme');if(t)document.currentScript.parentElement.dataset.diagTheme=t}catch(e){}" }} />
      <DiagnosticFrame nav={<DiagnosticNav />}>{children}</DiagnosticFrame>
    </div>
  );
}
