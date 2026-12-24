import { ArrowLeft } from 'lucide-react';
import { useState } from 'react';

interface PoliciesViewProps {
  initialTab?: 'privacy' | 'terms' | 'refund';
  onBack: () => void;
}

export default function PoliciesView({ initialTab = 'privacy', onBack }: PoliciesViewProps) {
  const [tab, setTab] = useState<'privacy' | 'terms' | 'refund'>(initialTab);

  return (
    <div className="min-h-screen bg-[#FAFAF8] text-[#1C2423]">
      <header className="sticky top-0 z-30 border-b border-[#E4E2DA] bg-[#FAFAF8]/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-6 py-4">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 text-sm font-medium text-[#134E4A] hover:underline"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to TrustCare
          </button>
          <span className="font-serif text-lg text-[#1C2423]">Legal & Patient Policies</span>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-6 py-12">
        <div className="flex flex-wrap gap-1 rounded-lg bg-[#F2F1EC] p-1 w-fit mb-10">
          {(
            [
              ['privacy', 'Privacy Policy'],
              ['terms', 'Terms of Use'],
              ['refund', 'Refund & Return Policy'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`rounded-md px-4 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                tab === id
                  ? 'bg-white text-[#1C2423] shadow-xs'
                  : 'text-[#5A6562] hover:text-[#1C2423]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {tab === 'privacy' && (
          <article className="space-y-6 text-sm leading-7 text-[#374240] max-w-3xl">
            <h1 className="font-serif text-3xl text-[#1C2423]">Privacy Policy</h1>
            <p className="text-xs text-[#5A6562]">Last updated: December 2026</p>
            <section className="space-y-2">
              <h2 className="font-serif text-xl text-[#1C2423]">1. Information We Collect</h2>
              <p>
                TrustCare collects only the personal and clinical information needed to
                deliver safe healthcare, coordinate appointments, issue digital prescriptions, and
                process authorized billing. This includes contact information, appointment history,
                insurance eligibility details, and clinician-authored consultation notes.
              </p>
            </section>
            <section className="space-y-2">
              <h2 className="font-serif text-xl text-[#1C2423]">2. Role-Based Protection</h2>
              <p>
                Access to patient charts, invoices, and prescriptions inside the clinic workspace is
                strictly protected by signed session tokens and role-based permissions limited to
                authorized Administrators, Physicians, and Reception staff. Public booking endpoints
                expose only anonymized slot availability.
              </p>
            </section>
            <section className="space-y-2">
              <h2 className="font-serif text-xl text-[#1C2423]">3. Google Maps Platform Notice</h2>
              <p>
                Our Contact section integrates Google Maps features solely to display the clinic&apos;s
                public street location and driving directions. No patient names, appointment details, or
                medical records are ever transmitted to Google Maps Platform. Use of the embedded map
                is subject to the{' '}
                <a
                  href="https://maps.google.com/help/terms_maps/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#134E4A] underline"
                >
                  Google Maps End User Additional Terms of Service
                </a>{' '}
                and the{' '}
                <a
                  href="https://policies.google.com/privacy"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#134E4A] underline"
                >
                  Google Privacy Policy
                </a>
                .
              </p>
            </section>
            <section className="space-y-2">
              <h2 className="font-serif text-xl text-[#1C2423]">4. Your Rights</h2>
              <p>
                You may request a copy of your visit history, correct inaccurate contact details, or
                request account deletion by contacting care@alderwoodclinic.example or visiting the
                clinic front desk with valid photo identification.
              </p>
            </section>
          </article>
        )}

        {tab === 'terms' && (
          <article className="space-y-6 text-sm leading-7 text-[#374240] max-w-3xl">
            <h1 className="font-serif text-3xl text-[#1C2423]">Terms of Use</h1>
            <p className="text-xs text-[#5A6562]">Last updated: December 2026</p>
            <section className="space-y-2">
              <h2 className="font-serif text-xl text-[#1C2423]">1. Emergency Disclaimer</h2>
              <p>
                TrustCare&apos;s online booking portal and remote video consultations are
                designed for routine, preventive, and non-life-threatening care. If you are
                experiencing a medical emergency, call 911 or proceed to the nearest emergency
                department immediately.
              </p>
            </section>
            <section className="space-y-2">
              <h2 className="font-serif text-xl text-[#1C2423]">2. Service Pricing & Estimates</h2>
              <p>
                Service menu prices published on our website represent standard uncomplicated visits.
                Prices may vary based on individual cases, diagnostic laboratory panels, specialist
                imaging, or additional treatment requirements. Clinicians review material adjustments
                with patients prior to performing procedures.
              </p>
            </section>
            <section className="space-y-2">
              <h2 className="font-serif text-xl text-[#1C2423]">3. Telehealth Eligibility</h2>
              <p>
                Remote consultations require patients to be physically located in jurisdictions where
                our clinicians are licensed. Certain physical examinations or controlled medications
                require an in-person clinic evaluation.
              </p>
            </section>
          </article>
        )}

        {tab === 'refund' && (
          <article className="space-y-6 text-sm leading-7 text-[#374240] max-w-3xl">
            <h1 className="font-serif text-3xl text-[#1C2423]">Refund & Return Policy</h1>
            <p className="text-xs text-[#5A6562]">Last updated: December 2026</p>
            <section className="space-y-2">
              <h2 className="font-serif text-xl text-[#1C2423]">1. Appointment Cancellations</h2>
              <p>
                Patients may cancel or reschedule appointments free of charge up to 24 hours before
                the scheduled start time. Prepaid deposits for timely cancellations are refunded in
                full to the original payment method within 5–7 business days.
              </p>
            </section>
            <section className="space-y-2">
              <h2 className="font-serif text-xl text-[#1C2423]">2. Late Cancellations & No-Shows</h2>
              <p>
                Cancellations made within 24 hours of the appointment or missed visits without notice
                may incur a $35 administrative fee. This fee is waived once for documented medical
                emergencies or severe weather closures.
              </p>
            </section>
            <section className="space-y-2">
              <h2 className="font-serif text-xl text-[#1C2423]">3. Diagnostic Panels & Completed Care</h2>
              <p>
                Unused prepaid diagnostic panels or aesthetic packages are eligible for a full refund
                within 30 days of purchase. Completed consultations, laboratory analyses already
                processed, and administered procedures are non-refundable.
              </p>
            </section>
          </article>
        )}
      </main>
    </div>
  );
}
