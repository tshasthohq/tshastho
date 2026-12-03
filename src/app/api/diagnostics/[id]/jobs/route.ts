import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

const hits = new Map<string, number[]>();
function limited(key: string, max: number, windowMs: number) {
  const now = Date.now();
  const arr = (hits.get(key) || []).filter((t) => now - t < windowMs);
  if (arr.length >= max) { hits.set(key, arr); return true; }
  arr.push(now);
  hits.set(key, arr);
  return false;
}
const todayDhaka = () => new Date(Date.now() + 6 * 3600000).toISOString().slice(0, 10);

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const dg = await prisma.diagnostic.findUnique({ where: { id }, select: { id: true, centerName: true } });
  if (!dg) return NextResponse.json({ message: "Paowa jayni" }, { status: 404 });
  const today = todayDhaka();
  const jobs = await prisma.diagnosticJobOpening.findMany({
    where: { diagnosticId: id, status: "OPEN", OR: [{ closeDate: null }, { closeDate: { gte: today } }] },
    select: { id: true, title: true, department: true, vacancies: true, description: true, requirements: true, closeDate: true },
    orderBy: { createdAt: "desc" }, take: 50,
  });
  return NextResponse.json({ success: true, center: dg.centerName, jobs });
}

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const ip = (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || "x";
  if (limited("apply:" + ip, 6, 3600000)) return NextResponse.json({ message: "Onek beshi chesta, pore abar korun" }, { status: 429 });

  const b: any = await req.json().catch(() => null);
  if (!b) return NextResponse.json({ message: "Tothyo thik nai" }, { status: 400 });
  const name = String(b.name || "").trim().slice(0, 80);
  let phone = String(b.phone || "").replace(/\D/g, "");
  if (phone.startsWith("880")) phone = "0" + phone.slice(3);
  const email = String(b.email || "").trim().slice(0, 120);
  const experience = String(b.experience || "").trim().slice(0, 200);
  const note = String(b.note || "").trim().slice(0, 500);
  const exp = b.expectedSalary === "" || b.expectedSalary == null ? null : Number(b.expectedSalary);
  if (name.length < 2) return NextResponse.json({ message: "Nam din" }, { status: 400 });
  if (!/^01[3-9]\d{8}$/.test(phone)) return NextResponse.json({ message: "Thik Bangladeshi mobile number din" }, { status: 400 });
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return NextResponse.json({ message: "Email thik nai" }, { status: 400 });
  if (exp != null && (!Number.isFinite(exp) || exp < 0 || exp > 10000000)) return NextResponse.json({ message: "Salary thik nai" }, { status: 400 });

  const job = await prisma.diagnosticJobOpening.findFirst({ where: { id: String(b.jobId || ""), diagnosticId: id, status: "OPEN" } });
  if (!job || (job.closeDate && job.closeDate < todayDhaka())) return NextResponse.json({ message: "Ei position ekhon khola nai" }, { status: 404 });

  const recent = await prisma.diagnosticCandidate.count({ where: { diagnosticId: id, phone, createdAt: { gte: new Date(Date.now() - 86400000) } } });
  if (recent >= 5) return NextResponse.json({ message: "Onek beshi apply, pore korun" }, { status: 429 });

  try {
    await prisma.diagnosticCandidate.create({
      data: { diagnosticId: id, openingId: job.id, name, phone, email: email || null, source: "WEBSITE", experience: experience || null, expectedSalary: exp, note: note || null },
    });
  } catch (e: any) {
    if (e?.code === "P2002") return NextResponse.json({ message: "Apni age-i ei position-e apply korechen" }, { status: 409 });
    return NextResponse.json({ message: "Apply hoyni, abar chesta korun" }, { status: 500 });
  }
  return NextResponse.json({ success: true });
}
