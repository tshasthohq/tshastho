"use client";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";
import { ArrowLeft } from "lucide-react";
import PrescriptionSheet from "@/components/doctor/PrescriptionSheet";
import RxReportsCard from "@/components/doctor/RxReportsCard";
import RxTestSendCard from "@/components/doctor/RxTestSendCard";
import { doctorFullTitle } from "@/lib/doctor-name";
export default function LocalRxViewPage() {
  const params = useParams(); const router = useRouter(); const { user } = useAuth();
  const [rx, setRx] = useState<any>(null); const [doctor, setDoctor] = useState<any>(null); const [loading, setLoading] = useState(true);
  useEffect(() => { if (!user || !params.id) return;
    Promise.all([fetch(`/api/doctor/local-prescriptions`, { credentials: "include" }).then(r => r.json()), fetch("/api/doctor/update-profile", { credentials: "include" }).then(r => r.json()).catch(() => ({}))])
      .then(([rxRes, docRes]) => { setRx((rxRes.prescriptions || []).find((x: any) => x.id === params.id)); if (docRes.doctor) setDoctor(docRes.doctor); }).finally(() => setLoading(false));
  }, [user, params.id]);
  if (loading) return <div className="p-6 text-center text-slate-500">Loading…</div>;
  if (!rx) return <div className="p-6 text-center text-slate-500">Prescription not found</div>;
  let saved: any = {}; try { if (typeof rx.notes === "string" && rx.notes.startsWith("__RX__")) saved = JSON.parse(rx.notes.slice(6)); } catch {}
  const patient = rx.localPatient;
  return (
    <div className="min-h-screen bg-slate-100 dark:bg-slate-950 pb-24 print:bg-white print:pb-0 print:min-h-0">
      <div className="print:hidden sticky top-0 z-20 px-4 py-3 text-white" style={{ background: "linear-gradient(90deg,#0456A8,#0EA0A9,#20B884)" }}>
        <button onClick={() => router.back()} className="p-2 bg-white/15 rounded-xl"><ArrowLeft size={20} /></button>
        <span className="font-extrabold ml-3">Prescription {rx.prescriptionNo}</span>
      </div>
      <div className="p-3 print:p-0 space-y-4">
        <PrescriptionSheet data={{
          prescriptionNo: rx.prescriptionNo, createdAt: rx.visitDate, patientName: patient?.name,
          ageGender: [patient?.age ? patient.age + " yr" : "", patient?.gender].filter(Boolean).join(" / "), phone: patient?.phone,
          chiefComplaint: rx.chiefComplaint, diagnosis: rx.diagnosis, investigations: rx.investigations, advice: rx.advice,
          followUpDate: rx.followUpDate, followUpNotes: rx.followUpNotes, items: (rx.items as any[]) || [],
          doctorName: doctorFullTitle({ ...(doctor || {}), user: { name: user?.name || doctor?.user?.name || doctor?.fullName || "Doctor" } }),
          degrees: doctor?.degrees, specialty: doctor?.specialty, hospital: doctor?.hospitalAffiliation, license: doctor?.licenseNumber,
          chamber: [rx.chamber?.name, doctor?.chamberAddress, doctor?.bookingPhone].filter(Boolean).join(" · "), signatureUrl: doctor?.signatureUrl,
          onArchive: async () => { const r = await fetch(`/api/doctor/local-prescriptions?id=${rx.id}`, { method: "DELETE", credentials: "include" }); if (r.ok) router.push("/doctor/prescriptions"); else throw new Error("Archive failed"); },
          settings: { ...(saved.rx || {}), caseHistory: saved.caseHistory || saved.rx?.caseHistory || "", diseasesBn: saved.rx?.diseasesBn || doctor?.subSpecialties || doctor?.services || "", diseasesEn: saved.rx?.diseasesEn || doctor?.subSpecialties || doctor?.services || "" },
        }} />
        <div className="print:hidden max-w-3xl mx-auto space-y-4"><RxReportsCard rxId={rx.id} investigations={rx.investigations} /><RxTestSendCard rxId={rx.id} rxNo={rx.prescriptionNo} patientName={patient?.name} patientPhone={patient?.phone} investigations={rx.investigations} /></div>
      </div>
    </div>
  );
}
