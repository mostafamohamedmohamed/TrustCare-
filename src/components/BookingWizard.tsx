import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  Clock,
  Mail,
  MessageSquare,
  X,
} from 'lucide-react';
import type {
  Appointment,
  ClinicService,
  DoctorProfile,
  HolidayItem,
  PublicSlot,
} from '../types/clinic';

interface BookingWizardProps {
  open: boolean;
  onClose: () => void;
  services: ClinicService[];
  doctors: DoctorProfile[];
  timeSlots: string[];
  bookedSlots: PublicSlot[];
  holidays: HolidayItem[];
  initialDoctorId?: string;
  initialServiceId?: string;
  initialDate?: string;
  initialTime?: string;
  onBooked: (appointment: Appointment) => void;
}

function formatDayShort(dateStr: string) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return {
    weekday: dt.toLocaleDateString('en-US', { weekday: 'short' }),
    day: dt.getDate(),
    month: dt.toLocaleDateString('en-US', { month: 'short' }),
    dayOfWeek: dt.getDay(),
  };
}

function getNext14Days(): string[] {
  const out: string[] = [];
  for (let i = 0; i < 14; i++) {
    const dt = new Date();
    dt.setDate(dt.getDate() + i);
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, '0');
    const d = String(dt.getDate()).padStart(2, '0');
    out.push(`${y}-${m}-${d}`);
  }
  return out;
}

export default function BookingWizard({
  open,
  onClose,
  services,
  doctors,
  timeSlots,
  bookedSlots,
  holidays,
  initialDoctorId,
  initialServiceId,
  initialDate,
  initialTime,
  onBooked,
}: BookingWizardProps) {
  const [step, setStep] = useState(1);
  const [doctorId, setDoctorId] = useState('');
  const [serviceId, setServiceId] = useState('');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [patientName, setPatientName] = useState('');
  const [patientMobile, setPatientMobile] = useState('');
  const [patientEmail, setPatientEmail] = useState('');
  const [insuranceProvider, setInsuranceProvider] = useState('Self-Pay');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmed, setConfirmed] = useState<Appointment | null>(null);

  const upcomingDays = useMemo(() => getNext14Days(), []);
  const holidayMap = useMemo(() => {
    const rec: Record<string, HolidayItem> = {};
    for (const h of holidays) rec[h.date] = h;
    return rec;
  }, [holidays]);

  useEffect(() => {
    if (!open) return;
    setConfirmed(null);
    setError('');
    const dId = initialDoctorId || '';
    const sId = initialServiceId || '';
    setDoctorId(dId);
    setServiceId(sId);
    setDate(initialDate || upcomingDays[0]);
    setTime(initialTime || '');
    if (dId && sId && initialDate && initialTime) {
      setStep(4);
    } else if (dId && sId) {
      setStep(3);
    } else if (dId) {
      setStep(2);
    } else {
      setStep(1);
    }
  }, [open, initialDoctorId, initialServiceId, initialDate, initialTime, upcomingDays]);

  if (!open) return null;

  const selectedDoctor = doctors.find((d) => d.id === doctorId);
  const availableServices = doctorId
    ? services.filter((s) => s.availableDoctorIds.includes(doctorId))
    : services;
  const selectedService = services.find((s) => s.id === serviceId);

  const isSlotBooked = (d: string, t: string) =>
    bookedSlots.some(
      (b) => b.doctorId === doctorId && b.date === d && b.time === t && b.status !== 'Cancelled',
    );

  const dayMeta = date ? formatDayShort(date) : null;
  const isClinicClosed =
    !dayMeta ||
    dayMeta.dayOfWeek === 0 ||
    Boolean(holidayMap[date] && holidayMap[date].note.toLowerCase().includes('closed')) ||
    (selectedDoctor ? !selectedDoctor.availableDays.includes(dayMeta.dayOfWeek) : false);

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!patientName.trim() || patientMobile.replace(/\D/g, '').length < 7) {
      setError('Please enter your full name and a valid mobile number.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch('/api/appointments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          doctorId,
          serviceId,
          date,
          time,
          patientName: patientName.trim(),
          patientMobile: patientMobile.trim(),
          patientEmail: patientEmail.trim(),
          insuranceProvider,
          notes: notes.trim(),
          source: 'Website',
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not confirm appointment.');
        return;
      }
      setConfirmed(data.appointment);
      onBooked(data.appointment);
      setStep(5);
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const steps = ['Doctor', 'Service', 'Date & Time', 'Patient Details', 'Confirmed'];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C2423]/50 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-wizard-title"
    >
      <div className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white border border-[#E4E2DA] shadow-2xl">
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#E4E2DA] bg-white px-6 py-4">
          <div>
            <h2 id="booking-wizard-title" className="font-serif text-xl text-[#1C2423]">
              Book an Appointment
            </h2>
            <p className="text-xs text-[#5A6562] mt-0.5">
              Step {step} of 5 · {steps[step - 1]}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close booking wizard"
            className="flex h-10 w-10 items-center justify-center rounded-lg text-[#5A6562] hover:bg-[#F2F1EC] hover:text-[#1C2423] transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Step indicator */}
        <div className="grid grid-cols-5 border-b border-[#E4E2DA] bg-[#FAFAF8]">
          {steps.map((label, idx) => {
            const num = idx + 1;
            const active = num === step;
            const done = num < step;
            return (
              <div
                key={label}
                className={`px-2 py-2.5 text-center text-[11px] font-medium transition-colors border-b-2 ${
                  active
                    ? 'border-[#134E4A] text-[#134E4A]'
                    : done
                      ? 'border-[#134E4A]/40 text-[#1C2423]'
                      : 'border-transparent text-[#5A6562]'
                }`}
              >
                {num}. {label}
              </div>
            );
          })}
        </div>

        <div className="p-6">
          {error && (
            <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
              {error}
            </div>
          )}

          {/* Step 1: Doctor */}
          {step === 1 && (
            <div className="space-y-3">
              <p className="text-sm text-[#5A6562] mb-4">
                Select your preferred clinician. Available appointments update in real time.
              </p>
              <div className="grid gap-3 sm:grid-cols-2">
                {doctors.map((doc) => {
                  const selected = doctorId === doc.id;
                  return (
                    <button
                      key={doc.id}
                      type="button"
                      onClick={() => {
                        setDoctorId(doc.id);
                        const stillValid = services.find(
                          (s) => s.id === serviceId && s.availableDoctorIds.includes(doc.id),
                        );
                        if (!stillValid) setServiceId('');
                        setTime('');
                        setStep(2);
                      }}
                      className={`flex items-start gap-3.5 rounded-xl border p-3.5 text-left transition-colors ${
                        selected
                          ? 'border-[#134E4A] bg-[#E6EFED]/50'
                          : 'border-[#E4E2DA] hover:border-[#134E4A]/50 hover:bg-[#FAFAF8]'
                      }`}
                    >
                      <img
                        src={doc.photo}
                        alt={doc.name}
                        referrerPolicy="no-referrer"
                        className="h-14 w-14 rounded-lg object-cover object-top shrink-0 bg-[#F2F1EC]"
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#1C2423] truncate">{doc.name}</p>
                        <p className="text-xs text-[#134E4A]">{doc.specialty}</p>
                        <p className="text-xs text-[#5A6562] mt-1 tabular-nums">
                          {doc.experienceYears} yrs · {doc.rating.toFixed(1)} rating
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Step 2: Service */}
          {step === 2 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between text-xs text-[#5A6562]">
                <span>Showing services offered by {selectedDoctor?.name}</span>
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="inline-flex items-center gap-1 font-medium text-[#134E4A] hover:underline"
                >
                  <ArrowLeft className="h-3.5 w-3.5" /> Change doctor
                </button>
              </div>
              <div className="divide-y divide-[#E4E2DA] rounded-xl border border-[#E4E2DA]">
                {availableServices.map((srv) => {
                  const selected = serviceId === srv.id;
                  return (
                    <button
                      key={srv.id}
                      type="button"
                      onClick={() => {
                        setServiceId(srv.id);
                        setStep(3);
                      }}
                      className={`flex w-full items-center justify-between gap-4 p-4 text-left transition-colors ${
                        selected ? 'bg-[#E6EFED]/50' : 'hover:bg-[#FAFAF8]'
                      }`}
                    >
                      <div>
                        <p className="text-sm font-semibold text-[#1C2423]">{srv.name}</p>
                        <p className="text-xs text-[#5A6562] mt-0.5 line-clamp-1">
                          {srv.category} · {srv.durationMinutes} min · {srv.priceNote}
                        </p>
                      </div>
                      <span className="font-mono text-sm font-medium text-[#134E4A] tabular-nums shrink-0">
                        ${srv.price}
                      </span>
                    </button>
                  );
                })}
              </div>
              <p className="text-xs text-[#5A6562]">
                Prices may vary based on individual cases and additional diagnostic panels.
              </p>
            </div>
          )}

          {/* Step 3: Interactive Date & Time */}
          {step === 3 && (
            <div className="space-y-5">
              <div className="flex items-center justify-between text-xs text-[#5A6562]">
                <span>
                  {selectedDoctor?.name} · {selectedService?.name}
                </span>
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="inline-flex items-center gap-1 font-medium text-[#134E4A] hover:underline"
                >
                  <ArrowLeft className="h-3.5 w-3.5" /> Change service
                </button>
              </div>

              <div>
                <p className="flex items-center gap-1.5 text-xs font-medium text-[#1C2423] mb-2.5">
                  <Calendar className="h-3.5 w-3.5 text-[#134E4A]" /> Choose Date
                </p>
                <div className="flex gap-2 overflow-x-auto pb-2">
                  {upcomingDays.map((d) => {
                    const meta = formatDayShort(d);
                    const holiday = holidayMap[d];
                    const unavailable =
                      meta.dayOfWeek === 0 ||
                      Boolean(holiday && holiday.note.toLowerCase().includes('closed')) ||
                      (selectedDoctor ? !selectedDoctor.availableDays.includes(meta.dayOfWeek) : false);
                    const active = date === d;
                    return (
                      <button
                        key={d}
                        type="button"
                        onClick={() => {
                          setDate(d);
                          setTime('');
                        }}
                        className={`flex min-w-[64px] shrink-0 flex-col items-center rounded-xl border px-3 py-2.5 transition-colors ${
                          active
                            ? 'border-[#134E4A] bg-[#134E4A] text-white'
                            : unavailable
                              ? 'border-[#E4E2DA] bg-[#F2F1EC] text-[#5A6562]/70'
                              : 'border-[#E4E2DA] bg-white text-[#1C2423] hover:border-[#134E4A]'
                        }`}
                      >
                        <span className="text-[11px]">{meta.weekday}</span>
                        <span className="font-mono text-base font-medium tabular-nums mt-0.5">
                          {meta.day}
                        </span>
                        <span className="text-[10px] opacity-80">{meta.month}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <p className="flex items-center gap-1.5 text-xs font-medium text-[#1C2423] mb-2.5">
                  <Clock className="h-3.5 w-3.5 text-[#134E4A]" /> Choose Available Time
                </p>
                {isClinicClosed ? (
                  <div className="rounded-xl border border-[#E4E2DA] bg-[#F2F1EC] p-4 text-sm text-[#5A6562]">
                    {holidayMap[date]
                      ? `${holidayMap[date].name}: ${holidayMap[date].note}.`
                      : `${selectedDoctor?.name || 'The clinic'} is not scheduled on this day. Please select another date.`}
                  </div>
                ) : (
                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                    {timeSlots.map((slot) => {
                      const booked = isSlotBooked(date, slot);
                      const [hh] = slot.split(':').map(Number);
                      const pastSat = dayMeta?.dayOfWeek === 6 && hh >= 15;
                      const disabled = booked || pastSat;
                      const active = time === slot;
                      return (
                        <button
                          key={slot}
                          type="button"
                          disabled={disabled}
                          onClick={() => setTime(slot)}
                          className={`rounded-lg border px-3 py-2.5 font-mono text-xs tabular-nums transition-colors ${
                            disabled
                              ? 'border-[#E4E2DA] bg-[#F2F1EC] text-[#5A6562]/50 line-through cursor-not-allowed'
                              : active
                                ? 'border-[#134E4A] bg-[#134E4A] text-white'
                                : 'border-[#E4E2DA] bg-white text-[#1C2423] hover:border-[#134E4A]'
                          }`}
                        >
                          {slot}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-[#E4E2DA]">
                <span className="text-xs text-[#5A6562]">Strikethrough slots are already reserved.</span>
                <button
                  type="button"
                  disabled={!time}
                  onClick={() => setStep(4)}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#134E4A] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#0F3D3A] disabled:opacity-40 transition-colors"
                >
                  Continue
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          {/* Step 4: Patient Details */}
          {step === 4 && (
            <form onSubmit={handleConfirm} className="space-y-4">
              <div className="rounded-xl border border-[#E4E2DA] bg-[#FAFAF8] p-4 flex flex-wrap items-center justify-between gap-3 text-sm">
                <div>
                  <p className="font-semibold text-[#1C2423]">{selectedService?.name}</p>
                  <p className="text-xs text-[#5A6562]">
                    {selectedDoctor?.name} · {date} at <span className="font-mono">{time}</span>
                  </p>
                </div>
                <span className="font-mono text-base font-medium text-[#134E4A] tabular-nums">
                  ${selectedService?.price}
                </span>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-[#1C2423]">Full Name *</span>
                  <input
                    required
                    type="text"
                    value={patientName}
                    onChange={(e) => setPatientName(e.target.value)}
                    placeholder="e.g. Jordan Ellis"
                    className="w-full rounded-lg border border-[#E4E2DA] px-3.5 py-2.5 text-sm text-[#1C2423] placeholder:text-[#5A6562]/60 focus:border-[#134E4A] focus:outline-none"
                  />
                </label>
                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-[#1C2423]">Mobile Number (SMS Confirmation) *</span>
                  <input
                    required
                    type="tel"
                    value={patientMobile}
                    onChange={(e) => setPatientMobile(e.target.value)}
                    placeholder="+1 (415) 555-0100"
                    className="w-full rounded-lg border border-[#E4E2DA] px-3.5 py-2.5 text-sm text-[#1C2423] placeholder:text-[#5A6562]/60 focus:border-[#134E4A] focus:outline-none"
                  />
                </label>
                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-[#1C2423]">Email Address</span>
                  <input
                    type="email"
                    value={patientEmail}
                    onChange={(e) => setPatientEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full rounded-lg border border-[#E4E2DA] px-3.5 py-2.5 text-sm text-[#1C2423] placeholder:text-[#5A6562]/60 focus:border-[#134E4A] focus:outline-none"
                  />
                </label>
                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-[#1C2423]">Insurance / Billing</span>
                  <select
                    value={insuranceProvider}
                    onChange={(e) => setInsuranceProvider(e.target.value)}
                    className="w-full rounded-lg border border-[#E4E2DA] bg-white px-3.5 py-2.5 text-sm text-[#1C2423] focus:border-[#134E4A] focus:outline-none"
                  >
                    <option value="Self-Pay">Self-Pay</option>
                    <option value="BlueCross BlueShield">BlueCross BlueShield</option>
                    <option value="Aetna Health">Aetna Health</option>
                    <option value="Cigna Healthcare">Cigna Healthcare</option>
                    <option value="UnitedHealthcare">UnitedHealthcare</option>
                    <option value="Humana Care">Humana Care</option>
                    <option value="Delta Dental Premier">Delta Dental Premier</option>
                  </select>
                </label>
              </div>

              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-[#1C2423]">Reason for Visit (Optional)</span>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Briefly share symptoms or questions for your doctor..."
                  className="w-full rounded-lg border border-[#E4E2DA] px-3.5 py-2.5 text-sm text-[#1C2423] placeholder:text-[#5A6562]/60 focus:border-[#134E4A] focus:outline-none"
                />
              </label>

              <div className="flex items-center justify-between pt-3 border-t border-[#E4E2DA]">
                <button
                  type="button"
                  onClick={() => setStep(3)}
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-[#5A6562] hover:text-[#1C2423]"
                >
                  <ArrowLeft className="h-4 w-4" /> Back
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#134E4A] px-6 py-2.5 text-sm font-medium text-white hover:bg-[#0F3D3A] disabled:opacity-60 transition-colors"
                >
                  {submitting ? 'Confirming...' : 'Confirm Appointment'}
                </button>
              </div>
            </form>
          )}

          {/* Step 5: Confirmation */}
          {step === 5 && confirmed && (
            <div className="space-y-5 py-2">
              <div className="flex items-start gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#E6EFED] text-[#134E4A]">
                  <Check className="h-6 w-6" />
                </div>
                <div>
                  <h3 className="font-serif text-2xl text-[#1C2423]">Appointment Confirmed</h3>
                  <p className="text-sm text-[#5A6562] mt-1">
                    Reference{' '}
                    <span className="font-mono font-medium text-[#1C2423]">
                      {confirmed.confirmationLog?.referenceCode}
                    </span>{' '}
                    has been reserved on the live clinic calendar.
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-[#E4E2DA] bg-[#FAFAF8] p-4 space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-[#5A6562]">Patient</span>
                  <span className="font-medium text-[#1C2423]">{confirmed.patientName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#5A6562]">Clinician</span>
                  <span className="font-medium text-[#1C2423]">{confirmed.doctorName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#5A6562]">Service</span>
                  <span className="font-medium text-[#1C2423]">{confirmed.serviceName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#5A6562]">Date & Time</span>
                  <span className="font-mono font-medium text-[#1C2423] tabular-nums">
                    {confirmed.date} · {confirmed.time}
                  </span>
                </div>
                <div className="flex justify-between pt-2 border-t border-[#E4E2DA]">
                  <span className="text-[#5A6562]">Estimated Visit Fee</span>
                  <span className="font-mono font-medium text-[#134E4A] tabular-nums">
                    ${confirmed.price}
                  </span>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3 text-xs text-[#1C2423]">
                <div className="flex items-center gap-2.5 rounded-lg border border-[#E4E2DA] px-3.5 py-3">
                  <MessageSquare className="h-4 w-4 text-[#134E4A] shrink-0" />
                  <span>SMS confirmation queued to {confirmed.patientMobile}</span>
                </div>
                <div className="flex items-center gap-2.5 rounded-lg border border-[#E4E2DA] px-3.5 py-3">
                  <Mail className="h-4 w-4 text-[#134E4A] shrink-0" />
                  <span>
                    {confirmed.confirmationLog?.emailSent
                      ? `Email confirmation queued to ${confirmed.patientEmail}`
                      : 'Add an email next time for receipt delivery'}
                  </span>
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-lg bg-[#134E4A] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#0F3D3A] transition-colors"
                >
                  Done
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
