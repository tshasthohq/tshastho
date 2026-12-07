// The public diagnostic pages draw their own top bar.
export default function DiagnosticsLayout({ children }: { children: React.ReactNode }) {
  return <div className="min-h-screen text-slate-900">{children}</div>;
}
