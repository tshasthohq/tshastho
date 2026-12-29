import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth/guards";
import { getDiagnosticFor } from "@/lib/diagnostic/context";
import { readMeta } from "@/lib/diagnostic-view";

export const dynamic = "force-dynamic";

// The owner edits what patients see on the public /diagnostics/<id> page.
export async function GET() {
  const auth = await requireRole(["DIAGNOSTIC_OWNER", "SUPER_ADMIN"]);
  if (auth.error) return auth.error;
  const d = await getDiagnosticFor(auth.user!);
  if (!d) return NextResponse.json({ message: "Diagnostic center not found" }, { status: 404 });
  const row = await prisma.diagnostic.findUnique({ where: { id: d.id }, select: { id: true, logo: true, tagline: true, coverImage: true, establishedYear: true, mapLat: true, mapLng: true, metadata: true } });
  const m = readMeta(row?.metadata);
  const signers = await prisma.diagnosticSigner.findMany({ where: { diagnosticId: d.id, isActive: true }, select: { id: true, name: true, designation: true }, orderBy: [{ isDefault: "desc" }, { name: "asc" }], take: 12 });
  return NextResponse.json({ success: true, page: { id: d.id, logo: row?.logo || "", tagline: row?.tagline || "", coverImage: row?.coverImage || "", establishedYear: row?.establishedYear ?? null, mapLat: row?.mapLat ?? null, mapLng: row?.mapLng ?? null, international: m.international, certifications: m.certs, signers, teamPhotos: m.teamPhotos, about: m.about, gallery: m.gallery, faqs: m.faqs, highlights: m.highlights, tourVideoUrl: m.tourVideoUrl, badge: m.badge } });
}

const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const url = (v: unknown) => { const s = str(v, 600); return s && (s.startsWith("/") || /^https?:\/\//i.test(s)) ? s : ""; };

export async function PATCH(req: Request) {
  const auth = await requireRole(["DIAGNOSTIC_OWNER"]);
  if (auth.error) return auth.error;
  const d = await getDiagnosticFor(auth.user!);
  if (!d) return NextResponse.json({ message: "Diagnostic center not found" }, { status: 404 });
  let b: Record<string, unknown>;
  try { b = await req.json(); } catch { return NextResponse.json({ message: "Invalid request" }, { status: 400 }); }

  const cur = await prisma.diagnostic.findUnique({ where: { id: d.id }, select: { metadata: true } });
  const meta: Record<string, unknown> = cur?.metadata && typeof cur.metadata === "object" && !Array.isArray(cur.metadata) ? { ...(cur.metadata as Record<string, unknown>) } : {};
  const data: Record<string, unknown> = {};

  if ("tagline" in b) data.tagline = str(b.tagline, 140) || null;
  if ("coverImage" in b) data.coverImage = url(b.coverImage) || null;
  if ("logo" in b) data.logo = url(b.logo) || null;
  if ("establishedYear" in b) {
    const y = b.establishedYear === "" || b.establishedYear == null ? null : Number(b.establishedYear);
    if (y !== null && (!Number.isInteger(y) || y < 1900 || y > new Date().getFullYear())) return NextResponse.json({ message: "Invalid established year" }, { status: 400 });
    data.establishedYear = y;
  }
  for (const [k, lim] of [["mapLat", 90], ["mapLng", 180]] as const) if (k in b) {
    const v = b[k] === "" || b[k] == null ? null : Number(b[k]);
    if (v !== null && (!Number.isFinite(v) || Math.abs(v) > lim)) return NextResponse.json({ message: "Invalid map location" }, { status: 400 });
    data[k] = v;
  }
  if ("teamPhotos" in b && b.teamPhotos && typeof b.teamPhotos === "object") {
    const o = b.teamPhotos as Record<string, unknown>; const out: Record<string, string> = {};
    Object.keys(o).slice(0, 40).forEach((k) => { const u = url(o[k]); if (u && k.length < 40) out[k] = u; });
    meta.teamPhotos = out;
  }
  if ("international" in b) meta.international = b.international === true;
  if ("certifications" in b && Array.isArray(b.certifications)) meta.certifications = b.certifications.map((x) => str(x, 40)).filter(Boolean).slice(0, 6);
  if ("about" in b) meta.about = str(b.about, 2000);
  if ("tourVideoUrl" in b) meta.tourVideoUrl = url(b.tourVideoUrl);
  if ("highlights" in b && Array.isArray(b.highlights)) meta.highlights = b.highlights.map((x) => str(x, 40)).filter(Boolean).slice(0, 6);
  if ("gallery" in b && Array.isArray(b.gallery)) meta.gallery = b.gallery.map((g) => { const o = (g || {}) as Record<string, unknown>; return { url: url(o.url), caption: str(o.caption, 40) }; }).filter((g) => g.url).slice(0, 24);
  if ("faqs" in b && Array.isArray(b.faqs)) meta.faqs = b.faqs.map((f) => { const o = (f || {}) as Record<string, unknown>; return { q: str(o.q, 160), a: str(o.a, 800) }; }).filter((f) => f.q && f.a).slice(0, 20);
  data.metadata = meta;

  await prisma.diagnostic.update({ where: { id: d.id }, data });
  return NextResponse.json({ success: true });
}
