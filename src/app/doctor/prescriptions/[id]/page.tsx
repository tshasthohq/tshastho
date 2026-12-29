"use client";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import PrescriptionSheet from "@/components/doctor/PrescriptionSheet";
export default function DoctorPrescriptionViewPage() {
  const params = useParams(); const router = useRouter();
  const [data, setData] = useState<any>(null); const [loading, setLoading] = useState(true);
  useEffect(() => { if (!params?.id) return;
    fetch(`/api/prescriptions/${params.id}`, { credentials: "include" }).then(r => r.json()).then(setData).catch(() => {}).finally(() => setLoading(false));
  }, [params.id]);
  if (loading) return <div className="p-6 text-center text-slate-500 dark:text-slate-300">Loading…</div>;
  const p = data?.prescription; if (!p) return <div className="p-6 text-center">Not found</div>;
  const doc = p.doctor || {};
  const age = p.patient?.patientProfile?.dateOfBirth ? Math.floor((Date.now() - new Date(p.patient.patientProfile.dateOfBirth).getTime()) / 31536000000) + " yrs" : (p.patient?.age ? p.patient.age + " yrs" : "");
  return (
    <div className="min-h-screen bg-slate-100 dark:bg-slate-950 pb-24 print:bg-white print:pb-0 print:min-h-0">
      <div className="print:hidden sticky top-0 z-20 px-4 py-3 text-white" style={{ background: "linear-gradient(90deg,#0456A8,#0EA0A9,#20B884)" }}>
        <button onClick={() => router.back()} className="p-2 bg-white/15 rounded-xl"><ArrowLeft size={20} /></button>
        <span className="font-extrabold ml-3">Prescription {p.prescriptionNo || ""}</span>
      </div>
      <div className="p-3 print:p-0">
        <PrescriptionSheet data={{
          prescriptionNo: p.prescriptionNo, createdAt: p.createdAt, patientName: p.patient?.name,
          ageGender: [age, p.patient?.patientProfile?.gender].filter(Boolean).join(" / "), phone: p.patient?.phone,
          chiefComplaint: p.chiefComplaint, diagnosis: p.diagnosis, investigations: p.investigations, advice: p.advice,
          followUpDate: p.followUpDate, followUpNotes: p.followUpNotes, items: p.items || [],
          doctorName: doc.name || p.doctorName || "Doctor",
          degrees: Array.isArray(doc.qualifications) ? doc.qualifications.map((q: any) => q.degree).join(", ") : (doc.degrees || doc.qualifications || ""),
          specialty: doc.specialty, hospital: doc.hospitalAffiliation || p.hospitalName, license: doc.licenseNumber || p.doctorRegNo,
          chamber: [doc.chamberAddress, doc.bookingPhone].filter(Boolean).join(" · "), signatureUrl: doc.signatureUrl,
          onArchive: async () => { const r = await fetch(`/api/doctor/prescriptions?id=${p.id}`, { method: "DELETE", credentials: "include" }); if (r.ok) router.push("/doctor/prescriptions"); else throw new Error("Archive failed"); },
          settings: { ...(p.metadata?.rx || {}), caseHistory: p.metadata?.caseHistory || p.metadata?.rx?.caseHistory || "", diseasesBn: p.metadata?.rx?.diseasesBn || doc.subSpecialties || doc.services || "", diseasesEn: p.metadata?.rx?.diseasesEn || doc.subSpecialties || doc.services || "" },
        }} />
      </div>
    </div>
  );
}
