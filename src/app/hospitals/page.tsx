import { searchHospitalsView, getHospitalFilterOptions } from '@/lib/hospital-view';
import { FILTER_SERVICES } from '@/lib/hospital-service-presets';
import HospitalsList from '@/components/hospitals/HospitalsList';

export const metadata = {
  title: 'Find Hospitals | Tshastho',
  description: 'Search verified hospitals across Bangladesh — departments, doctors, emergency care and appointments.',
};

type SP = Record<string, string | string[] | undefined>;
const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? '';
const many = (v: string | string[] | undefined) => (Array.isArray(v) ? v : v ? [v] : []);

export default async function HospitalsPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const q = first(sp.q).trim().slice(0, 80);
  const city = first(sp.city).trim().slice(0, 80);
  const emergency = first(sp.emergency) === '1';
  const is24x7 = first(sp.is24x7) === '1';
  const services = Array.from(new Set(many(sp.service).filter((x) => FILTER_SERVICES.includes(x)))).slice(0, 4);
  const area = first(sp.area).trim().slice(0, 80);
  const depts = Array.from(new Set(many(sp.dept).map((x) => x.slice(0, 80)))).slice(0, 8);
  const minRating = [4.5, 4, 3.5].includes(parseFloat(first(sp.rating))) ? parseFloat(first(sp.rating)) : 0;
  const types = Array.from(new Set(many(sp.type).map((x) => x.slice(0, 40)))).slice(0, 6);
  const sortRaw = first(sp.sort);
  const sort = sortRaw === 'doctors' || sortRaw === 'name' || sortRaw === 'rating' ? sortRaw : 'popular';
  const page = Math.max(1, parseInt(first(sp.page) || '1', 10) || 1);

  const [res, opts] = await Promise.all([
    searchHospitalsView({ q, city, area, types, emergency, is24x7, services, depts, minRating, sort, page }),
    getHospitalFilterOptions(),
  ]);

  return (
    <HospitalsList
      items={res.items}
      total={res.total}
      page={res.page}
      pages={res.pages}
      pageSize={res.pageSize}
      q={q}
      city={city}
      types={types}
      emergency={emergency}
      is24x7={is24x7}
      services={services}
      depts={depts}
      minRating={minRating}
      area={area}
      sort={sort}
      cities={opts.cities}
      areas={opts.areas}
      deptOptions={opts.depts}
      typeOptions={opts.types}
      filterServices={FILTER_SERVICES}
    />
  );
}
