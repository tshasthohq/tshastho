export default function Loading() {
  return (
    <div className="space-y-4" role="status" aria-live="polite" aria-label="Load hocche">
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <p className="diag-loading-note">
          <span className="h-6 w-6 shrink-0 animate-spin rounded-full border-[3px] border-teal-600 border-t-transparent" />
          Load hocche — ektu opekkha korun…
        </p>
        <p className="mt-2 text-sm font-semibold text-slate-600">Data ashle ekhanei dekhabe — khali mone holeo opekkha korun, false empty na.</p>
      </div>
      <div className="animate-pulse space-y-4" aria-hidden="true">
        <div className="h-8 w-56 rounded-xl bg-slate-200" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (<div key={i} className="h-24 rounded-2xl bg-slate-200" />))}
        </div>
        <div className="h-64 rounded-2xl bg-slate-200" />
      </div>
    </div>
  );
}
