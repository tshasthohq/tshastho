import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export const metadata = { title: "Blood donation disclaimer" };

export default function BloodDisclaimerPage() {
  return (
    <main className="max-w-2xl mx-auto px-4 py-6 space-y-5 text-slate-800">
      <Link href="/blood-bank" className="inline-flex items-center gap-1.5 text-sm font-semibold text-red-600">
        <ArrowLeft className="w-4 h-4" /> Blood Bank
      </Link>
      <h1 className="text-2xl font-extrabold">Medical and safety notice</h1>
      <p className="text-sm text-slate-500">Please read this before you request blood, donate or join a camp.</p>

      <section className="space-y-1.5">
        <h2 className="font-bold">We connect people. We are not a medical provider.</h2>
        <p className="text-sm leading-relaxed">
          This service helps patients, donors and blood banks find each other. It does not give medical advice, does not test or store blood itself and does not replace a doctor.
        </p>
      </section>

      <section className="space-y-1.5">
        <h2 className="font-bold">In an emergency</h2>
        <p className="text-sm leading-relaxed">
          If a life is in danger, call 999 or go to the nearest hospital straight away. Do not wait for a reply on this app.
        </p>
      </section>

      <section className="space-y-1.5">
        <h2 className="font-bold">Donor eligibility is only a guide</h2>
        <p className="text-sm leading-relaxed">
          The eligibility check and the &quot;next donation date&quot; shown here are general guidance. The blood bank or hospital doctor decides whether you can donate, after their own health screening. If they say no, please follow their decision.
        </p>
      </section>

      <section className="space-y-1.5">
        <h2 className="font-bold">Always confirm at the hospital or blood bank</h2>
        <p className="text-sm leading-relaxed">
          Blood group, compatibility and crossmatch must be checked by a licensed blood bank before any transfusion. Stock levels and offers shown here may be out of date, so call the blood bank to confirm.
        </p>
      </section>

      <section className="space-y-1.5">
        <h2 className="font-bold">Donation must be voluntary</h2>
        <p className="text-sm leading-relaxed">
          Never pay or accept money for donating blood, and report anyone who asks. Use the Report button on any request or donor that looks fake, abusive or wrong.
        </p>
      </section>

      <section className="space-y-1.5">
        <h2 className="font-bold">Your contact details</h2>
        <p className="text-sm leading-relaxed">
          A patient&apos;s phone number is shown only to donors who accept the request. You can download or delete your donor data from your blood profile at any time.
        </p>
      </section>

      <p className="text-xs text-slate-500 pt-2">
        See also our <Link href="/privacy" className="underline">Privacy Policy</Link> and <Link href="/terms" className="underline">Terms</Link>.
      </p>
    </main>
  );
}
