import Link from 'next/link';
import { getHospitalDoctors } from '@/lib/hospital-public';

const card =
  'rounded-3xl border border-white/70 bg-white/95 backdrop-blur-xl shadow-[0_8px_30px_rgba(30,64,175,0.08)]';

export default async function HospitalDoctors({ hospitalId }: { hospitalId: string }) {
  const rows = await getHospitalDoctors(hospitalId);
  if (rows.length === 0) return null;

  return (
    <section className="mt-6">
      <h2 className="text-lg font-semibold text-slate-900">Doctors ({rows.length})</h2>
      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
        {rows.map((r) => {
          const name = r.doctor.user?.name ?? 'Doctor';
          const fee = Number(r.doctor.consultationFee);
          const rating = Number(r.doctor.averageRating);
          return (
            <div key={r.id} className={`${card} flex flex-col p-4`}>
              <div className="flex items-start gap-3">
                {r.doctor.user?.avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={r.doctor.user?.avatarUrl} alt="" className="h-14 w-14 rounded-2xl object-cover" />
                ) : (
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-lg font-bold text-blue-600">
                    {name.charAt(0).toUpperCase()}
                  </div>
                )}
                <div className="min-w-0">
                  <h3 className="truncate font-semibold text-slate-900">{name}</h3>
                  <p className="truncate text-sm text-slate-600">{r.designation || r.doctor.specialty}</p>
                  {r.department && <p className="truncate text-xs text-slate-500">{r.department}</p>}
                </div>
              </div>
              <p className="mt-2 text-xs text-slate-500">
                {r.branch.name}{r.branch.city ? `, ${r.branch.city}` : ''}
              </p>
              <div className="mt-2 flex flex-wrap gap-x-3 text-xs text-slate-600">
                {r.doctor.experience > 0 && <span>{r.doctor.experience} yrs exp</span>}
                {rating > 0 && <span>★ {rating.toFixed(1)} ({r.doctor.totalReviews})</span>}
                {fee > 0 && <span>Fee ৳{fee}</span>}
              </div>
              <Link
                href={`/doctors/${r.doctor.id}?hospital=${hospitalId}&branch=${r.branch.id}`}
                className="mt-3 block rounded-2xl bg-blue-600 px-4 py-2.5 text-center text-sm font-semibold text-white"
              >
                Book appointment
              </Link>
            </div>
          );
        })}
      </div>
    </section>
  );
}
