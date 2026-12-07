import { notFound } from 'next/navigation';
import { getDiagnosticDetail } from '@/lib/diagnostic-view';
import DiagnosticDetail from '@/components/diagnostics/DiagnosticDetail';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const d = await getDiagnosticDetail(id).catch(() => null);
  return { title: d ? `${d.name} | Diagnostic Center | Tshastho` : 'Diagnostic Center | Tshastho' };
}

export default async function DiagnosticDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const d = await getDiagnosticDetail(id);
  if (!d) notFound();
  return <DiagnosticDetail d={d} />;
}
