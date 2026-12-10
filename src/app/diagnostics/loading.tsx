export default function Loading() {
  return (
    <div className="mx-auto max-w-6xl animate-pulse space-y-4 px-4 py-8">
      <div className="h-10 w-72 rounded-xl bg-slate-200" />
      <div className="h-12 rounded-2xl bg-slate-200" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="h-44 rounded-2xl bg-slate-200" />
        ))}
      </div>
    </div>
  );
}
