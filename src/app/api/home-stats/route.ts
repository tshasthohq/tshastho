import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// Ei shongkhar niche hole home page e dekhabe na
const MIN = { patients: 100, doctors: 10, hospitals: 5, ratings: 20, reviews: 3 };

const mask = (name?: string | null) => (Array.from((name || "").trim())[0] || "U") + "***";

export async function GET() {
  try {
    const doctorWhere = { isPublic: true, isReported: false };
    const pharmacyWhere = { status: "PUBLISHED", flaggedBy: null };
    const withText = { AND: [{ comment: { not: null } }, { comment: { not: "" } }] };
    const [patients, doctors, hospitals, dr, ph, drList, phList] = await Promise.all([
      prisma.user.count({ where: { role: "CUSTOMER" as any, isActive: true } }),
      prisma.doctor.count({ where: { verificationStatus: "VERIFIED" as any } }),
      prisma.hospital.count({ where: { status: "APPROVED" as any, deletedAt: null } }),
      prisma.doctorReview.aggregate({ where: doctorWhere, _sum: { rating: true }, _count: { _all: true } }),
      prisma.pharmacyReview.aggregate({ where: pharmacyWhere, _sum: { rating: true }, _count: { _all: true } }),
      prisma.doctorReview.findMany({ where: { ...doctorWhere, ...withText }, orderBy: { createdAt: "desc" }, take: 3,
        select: { id: true, rating: true, comment: true, createdAt: true, patient: { select: { name: true } } } }),
      prisma.pharmacyReview.findMany({ where: { ...pharmacyWhere, ...withText }, orderBy: { createdAt: "desc" }, take: 3,
        select: { id: true, rating: true, comment: true, createdAt: true, customer: { select: { name: true } } } }),
    ]);

    const ratings = dr._count._all + ph._count._all;
    const average = ratings ? ((dr._sum.rating || 0) + (ph._sum.rating || 0)) / ratings : 0;
    const stats = [
      patients >= MIN.patients && { key: "patients", value: patients.toLocaleString("en-US"), label: "Registered Patients" },
      doctors >= MIN.doctors && { key: "doctors", value: doctors.toLocaleString("en-US"), label: "Verified Doctors" },
      hospitals >= MIN.hospitals && { key: "hospitals", value: hospitals.toLocaleString("en-US"), label: "Hospitals & Clinics" },
      ratings >= MIN.ratings && { key: "rating", value: average.toFixed(1) + "/5", label: "User Rating" },
    ].filter(Boolean);
    const list = [
      ...drList.map((r) => ({ ...r, name: mask(r.patient?.name) })),
      ...phList.map((r) => ({ ...r, name: mask(r.customer?.name) })),
    ].sort((a, b) => +b.createdAt - +a.createdAt).slice(0, 3)
      .map(({ id, rating, comment, name }) => ({ id, rating, comment, name }));

    return NextResponse.json({
      stats: stats.length >= 3 ? stats : [],
      reviews: list.length >= MIN.reviews ? list : [],
      // shudhu development e ashol shongkha dekhabe
      ...(process.env.NODE_ENV !== "production" && { raw: { patients, doctors, hospitals, ratings, reviewsWithText: list.length } }),
    });
  } catch (error) {
    console.error("home-stats", error);
    return NextResponse.json({ stats: [], reviews: [] }, { status: 500 });
  }
}
