'use client';

export type Branch = { id: string; name: string; city: string | null; isActive: boolean };

export type Member = {
  id: string;
  role: string;
  status: string;
  branchIds: string[];
  createdAt: string;
  user: { id: string; name: string; email: string; phone: string | null };
};

export type Invite = {
  id: string;
  email: string | null;
  role: string;
  branchIds: string[];
  expiresAt: string;
};

export const card =
  'rounded-3xl border border-white/70 bg-white/95 backdrop-blur-xl shadow-[0_8px_30px_rgba(30,64,175,0.08)]';
export const field =
  'w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100';

export function errMsg(j: unknown, fallback: string): string {
  const e = (j as { error?: unknown } | null)?.error;
  if (typeof e === 'string') return e;
  const m = (e as { message?: unknown } | null)?.message;
  return typeof m === 'string' ? m : fallback;
}

export function BranchPicker({
  branches,
  value,
  onChange,
}: {
  branches: Branch[];
  value: string[];
  onChange: (v: string[]) => void;
}) {
  const shown = branches.filter((b) => b.isActive || value.includes(b.id));
  return (
    <div className="space-y-1.5">
      <p className="text-xs font-medium text-slate-600">Branches (কোন শাখায় কাজ করবে)</p>
      {shown.map((b) => (
        <label key={b.id} className="flex items-center gap-2 text-sm text-slate-700">
          <input
            type="checkbox"
            checked={value.includes(b.id)}
            onChange={() => onChange(value.includes(b.id) ? value.filter((x) => x !== b.id) : [...value, b.id])}
          />
          {b.name}
          {b.city ? ` — ${b.city}` : ''}
          {!b.isActive ? ' (inactive)' : ''}
        </label>
      ))}
    </div>
  );
}
