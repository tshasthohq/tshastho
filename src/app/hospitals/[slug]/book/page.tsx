import { notFound } from 'next/navigation';
import { getPublicHospital, getHospitalDoctors } from '@/lib/hospital-public';
import { getHospitalExtras } from '@/lib/hospital-view';
import HospitalBook, { type BookData } from '@/components/hospitals/HospitalBook';

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || '';

export async function generateMetadata({ params }: Pick<Props, 'params'>) {
  const { slug } = await params;
  const h = await getPublicHospital(slug);
  return { title: h ? `Book Appointment — ${h.name} | Tshastho` : 'Book Appointment | Tshastho' };
}

export default async function HospitalBookPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const sp = await searchParams;
  const h = await getPublicHospital(slug);
  if (!h) notFound();
  const [rows, x] = await Promise.all([getHospitalDoctors(h.id), getHospitalExtras(h.id)]);
  const main = h.branches[0];
  const seen = new Set<string>();
  const depts: string[] = [];
  h.branches.forEach((b) => b.departments.forEach((d) => { const k = d.name.trim().toLowerCase(); if (!seen.has(k)) { seen.add(k); depts.push(d.name.trim()); } }));
  // departments that only exist on a doctor's record still need to be selectable
  rows.forEach((r) => { const n = (r.department || '').trim(); if (n && !seen.has(n.toLowerCase())) { seen.add(n.toLowerCase()); depts.push(n); } });

  const data: BookData = {
    slug: h.slug,
    name: h.name,
    logo: h.logo,
    cover: h.coverImage,
    verified: !!h.verifiedAt,
    rating: x.rating,
    reviews: x.reviews,
    place: main ? [main.area, main.city].filter(Boolean).join(', ') : '',
    depts,
    phone: main?.phone || h.phone || '',
    doctors: rows.map((r) => ({
      id: r.id,
      doctorId: r.doctor.id,
      name: r.doctor.user?.name ?? 'Doctor',
      avatar: r.doctor.user?.avatarUrl ?? null,
      designation: r.designation,
      department: r.department,
      specialty: r.doctor.specialty,
      fee: Number(r.doctor.consultationFee) || 0,
      rating: Number(r.doctor.averageRating) || 0,
      reviews: r.doctor.totalReviews || 0,
    })),
    initial: { dept: one(sp.dept), doctor: one(sp.doctor), date: one(sp.date), time: one(sp.time) },
  };
  return <HospitalBook data={data} />;
}
