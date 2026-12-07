"use client";
/* Drawn fallbacks used when the optional photos in /public/images/diag are not there. */
export function LabArt({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 400 260" className={className} aria-hidden>
      <defs>
        <linearGradient id="la-g1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#60a5fa" /><stop offset="1" stopColor="#1d4ed8" /></linearGradient>
        <linearGradient id="la-g2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#6ee7b7" /><stop offset="1" stopColor="#059669" /></linearGradient>
      </defs>
      <circle cx="300" cy="120" r="110" fill="#dbeafe" opacity=".7" />
      <rect x="236" y="40" width="26" height="150" rx="13" fill="#fff" stroke="#93c5fd" strokeWidth="3" />
      <rect x="240" y="104" width="18" height="82" rx="9" fill="url(#la-g1)" />
      <rect x="276" y="62" width="26" height="130" rx="13" fill="#fff" stroke="#93c5fd" strokeWidth="3" />
      <rect x="280" y="120" width="18" height="68" rx="9" fill="url(#la-g2)" />
      <rect x="316" y="82" width="26" height="110" rx="13" fill="#fff" stroke="#93c5fd" strokeWidth="3" />
      <rect x="320" y="132" width="18" height="56" rx="9" fill="url(#la-g1)" />
      <path d="M92 70h56v38l34 74a14 14 0 0 1-13 20H71a14 14 0 0 1-13-20l34-74z" fill="#fff" stroke="#60a5fa" strokeWidth="4" strokeLinejoin="round" />
      <path d="M78 150h84l20 32a14 14 0 0 1-13 20H71a14 14 0 0 1-13-20z" fill="url(#la-g1)" opacity=".85" />
      <rect x="86" y="58" width="68" height="14" rx="7" fill="#bfdbfe" />
      <circle cx="108" cy="132" r="6" fill="#fff" opacity=".8" /><circle cx="134" cy="150" r="4" fill="#fff" opacity=".8" />
      <rect x="40" y="222" width="320" height="10" rx="5" fill="#bfdbfe" />
    </svg>
  );
}
export function CenterArt({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 320 220" className={className} preserveAspectRatio="xMidYMid slice" aria-hidden>
      <defs><linearGradient id="ca-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#7dd3fc" /><stop offset="1" stopColor="#e0f2fe" /></linearGradient>
        <linearGradient id="ca-gl" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#38bdf8" /><stop offset="1" stopColor="#1d4ed8" /></linearGradient></defs>
      <rect width="320" height="220" fill="url(#ca-sky)" />
      <rect x="60" y="48" width="200" height="130" rx="6" fill="#f8fafc" /><rect x="60" y="48" width="200" height="14" fill="#e2e8f0" />
      <rect x="110" y="30" width="100" height="148" rx="6" fill="url(#ca-gl)" opacity=".9" />
      {[0, 1, 2, 3].map((r) => [0, 1, 2, 3].map((c) => <rect key={r + "-" + c} x={120 + c * 22} y={42 + r * 28} width="16" height="18" rx="2" fill="#fff" opacity=".35" />))}
      {[0, 1, 2].map((r) => [0, 1].map((c) => <rect key={"l" + r + c} x={70 + c * 22} y={74 + r * 30} width="14" height="18" rx="2" fill="#bae6fd" />))}
      {[0, 1, 2].map((r) => [0, 1].map((c) => <rect key={"r" + r + c} x={218 + c * 22} y={74 + r * 30} width="14" height="18" rx="2" fill="#bae6fd" />))}
      <rect x="140" y="140" width="40" height="38" fill="#0f172a" opacity=".55" />
      <rect y="178" width="320" height="42" fill="#86efac" /><rect y="196" width="320" height="24" fill="#cbd5e1" />
    </svg>
  );
}
