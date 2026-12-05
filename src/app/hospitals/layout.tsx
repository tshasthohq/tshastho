// The hospital pages draw their own top bar (desktop) and app bar (phone).
export default function HospitalsLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen text-slate-900" style={{ background: 'linear-gradient(180deg,#dbeafe 0%,#eff6ff 38%,#f8fafc 100%)' }}>
      {children}
    </div>
  );
}
