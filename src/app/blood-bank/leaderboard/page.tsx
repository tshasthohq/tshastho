"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

type Row = { name: string; count: number };

export default function LeaderboardPage() {
  const [data, setData] = useState<{ teams: Row[]; monthTeams?: Row[]; monthLabel?: string; districts: Row[]; minTeam: number } | null>(null);
  const [err, setErr] = useState("");
  const [team, setTeam] = useState("");
  const [copied, setCopied] = useState(false);
  const [origin, setOrigin] = useState("https://tshastho.com");

  useEffect(() => {
    setOrigin(window.location.origin);
    fetch("/api/blood/leaderboard")
      .then((r) => r.json().then((j) => ({ ok: r.ok, j })))
      .then(({ ok, j }) => (ok ? setData(j) : setErr(j.error || "Failed to load")))
      .catch(() => setErr("Network error"));
  }, []);

  const name = team.trim().slice(0, 40);
  const link = origin + "/blood-bank/donate?src=club" + (name ? "&team=" + encodeURIComponent(name) : "");
  const text = "Join our team" + (name ? " " + name : "") + " as a blood donor on Tshastho:";

  const List = ({ rows }: { rows: Row[] }) => (
    <div className="space-y-2">
      {rows.map((r, i) => (
        <div key={r.name} className="flex items-center justify-between rounded-xl bg-white border border-slate-200 px-4 py-3">
          <span className="font-bold text-slate-800">
            <span className="text-red-600 mr-2">{i + 1}</span>
            {r.name}
          </span>
          <span className="text-sm font-bold text-red-600">{r.count} donors</span>
        </div>
      ))}
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 p-4 pb-24">
      <div className="max-w-xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Donor leaderboard</h1>
          <p className="text-sm text-slate-500 mt-1">Which teams and districts have the most registered donors.</p>
        </div>

        {err && <p className="text-sm text-red-600">{err}</p>}
        {!data && !err && <p className="text-sm text-slate-500">Loading...</p>}

        {data && (
          <>
            <section>
              <h2 className="font-bold text-slate-900 mb-1">Team challenge: {data.monthLabel || "This month"}</h2>
              <p className="text-xs text-slate-500 mb-2">New donors who joined through each team this month.</p>
              {(data.monthTeams || []).length === 0 ? (
                <p className="text-sm text-slate-500">No team has 2 new donors this month yet. Share your team link to lead the challenge!</p>
              ) : (
                <List rows={data.monthTeams || []} />
              )}
            </section>
            <section>
              <h2 className="font-bold text-slate-900 mb-2">Top teams</h2>
              {data.teams.length === 0 ? (
                <p className="text-sm text-slate-500">
                  No team has {data.minTeam} donors yet. Be the first: add your club or department name when you register.
                </p>
              ) : (
                <List rows={data.teams} />
              )}
            </section>
            <section>
              <h2 className="font-bold text-slate-900 mb-2">Top districts</h2>
              {data.districts.length === 0 ? <p className="text-sm text-slate-500">No donors yet.</p> : <List rows={data.districts} />}
            </section>
          </>
        )}

        <section className="rounded-2xl bg-rose-50 border border-rose-100 p-4">
          <h2 className="font-bold text-rose-800">Make a link for your team</h2>
          <p className="text-xs text-rose-700 mt-1">Club, department or group admin? Type your team name and share the link. Everyone who joins through it is added to your team.</p>
          <input
            className="mt-3 w-full rounded-xl border border-rose-200 bg-white px-3 py-2.5 text-sm"
            placeholder="Team name (max 40 characters)"
            maxLength={40}
            value={team}
            onChange={(e) => setTeam(e.target.value)}
          />
          <p className="text-xs text-slate-500 mt-2 break-all">{link}</p>
          <div className="grid grid-cols-2 gap-2 mt-3">
            <a
              href={"https://wa.me/?text=" + encodeURIComponent(text + " " + link)}
              target="_blank"
              rel="noopener noreferrer"
              className="text-center py-2 rounded-lg bg-green-600 text-white text-xs font-bold"
            >
              Share on WhatsApp
            </a>
            <button
              type="button"
              onClick={() => {
                try {
                  navigator.clipboard.writeText(link);
                  setCopied(true);
                } catch {}
              }}
              className="py-2 rounded-lg bg-slate-700 text-white text-xs font-bold"
            >
              {copied ? "Link copied" : "Copy link"}
            </button>
          </div>
        </section>

        <Link href="/blood-bank/donate" className="block text-center py-3 rounded-xl bg-red-600 text-white font-bold text-sm">
          Become a donor
        </Link>
      </div>
    </div>
  );
}
