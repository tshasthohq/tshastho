"use client";
import { useRouter } from "next/navigation";
import { useRequireAuth } from "@/hooks/useRequireAuth";

export default function DoctorSubscribePage() {
  const { user, loading } = useRequireAuth(["DOCTOR", "DOCTOR_STAFF", "SUPER_ADMIN"]);
  const router = useRouter();
  if (loading || !user) return null;
  return (
    <div className="mx-auto max-w-lg space-y-4 p-6">
      <div className="rounded-2xl bg-gradient-to-r from-blue-600 to-teal-500 p-6 text-white shadow">
        <h1 className="text-xl font-bold">Subscription dorkar</h1>
        <p className="mt-1 text-sm opacity-90">e-Prescription ar Doctor module-er puro feature subscription-er moddhe.</p>
      </div>
      <div className="rounded-2xl border bg-white p-5 text-sm text-slate-600">
        Subscription plan shirshi-i ekhane dekhabe. Apnar jonno plan chalu holei prescription, chamber, serial sob feature ekshathe unlock hoye jabe.
      </div>
      <button onClick={() => router.back()} className="rounded-xl bg-slate-100 px-4 py-2 text-sm font-medium">Fire jao</button>
    </div>
  );
}
