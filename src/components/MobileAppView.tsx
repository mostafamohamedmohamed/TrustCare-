import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Bell,
  Calendar,
  Check,
  CreditCard,
  Home,
  LogOut,
  Mic,
  MicOff,
  PhoneOff,
  Send,
  Settings,
  Smartphone,
  User,
  Video,
  VideoOff,
} from 'lucide-react';
import type {
  Appointment,
  Invoice,
  NextAvailableSlot,
  NotificationItem,
  PatientRecord,
  Prescription,
  PublicClinicData,
} from '../types/clinic';

interface MobileAppViewProps {
  data: PublicClinicData;
  nextSlot: NextAvailableSlot | null;
  onBackToWebsite: () => void;
  onBookingCreated: () => void;
}

type MobileTab = 'home' | 'calendar' | 'consult' | 'notifications' | 'profile';
type LangCode = 'en' | 'es' | 'fr';

const COPY: Record<
  LangCode,
  {
    greeting: string;
    nextSlot: string;
    bookNow: string;
    announcements: string;
    payNow: string;
    signOut: string;
  }
> = {
  en: {
    greeting: 'Welcome back',
    nextSlot: 'Next Available Slot',
    bookNow: 'Book Now',
    announcements: 'Clinic Announcements',
    payNow: 'Pay Balance',
    signOut: 'Sign Out',
  },
  es: {
    greeting: 'Bienvenido',
    nextSlot: 'Próxima cita disponible',
    bookNow: 'Reservar ahora',
    announcements: 'Avisos de la clínica',
    payNow: 'Pagar saldo',
    signOut: 'Cerrar sesión',
  },
  fr: {
    greeting: 'Bon retour',
    nextSlot: 'Prochain créneau libre',
    bookNow: 'Réserver',
    announcements: 'Annonces de la clinique',
    payNow: 'Payer le solde',
    signOut: 'Déconnexion',
  },
};

const ONBOARDING_SLIDES = [
  {
    title: 'Care without the waiting room',
    body: 'See real-time doctor schedules, reserve same-day visits, and receive instant SMS and email confirmations.',
  },
  {
    title: 'Video consultations & e-prescriptions',
    body: 'Connect securely with TrustCare clinicians over live video or audio and receive digital prescriptions right inside your profile.',
  },
  {
    title: 'Effortless records & mobile pay',
    body: 'Track visit history, 24-hour reminders, lab updates, and settle balances with Apple Pay, Google Pay, or Card.',
  },
];

interface ChatMsg {
  id: string;
  sender: string;
  senderRole: string;
  text: string;
  timestamp: string;
}

function isoDate(offset = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export default function MobileAppView({
  data,
  nextSlot,
  onBackToWebsite,
  onBookingCreated,
}: MobileAppViewProps) {
  const [stage, setStage] = useState<'onboarding' | 'register' | 'app'>('onboarding');
  const [slideIndex, setSlideIndex] = useState(0);

  // Registration & OTP state
  const [regName, setRegName] = useState('');
  const [regMobile, setRegMobile] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [previewOtp, setPreviewOtp] = useState('');
  const [otpInput, setOtpInput] = useState('');
  const [regError, setRegError] = useState('');
  const [token, setToken] = useState('');

  // Authenticated patient data
  const [patient, setPatient] = useState<PatientRecord | null>(null);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  // App UI state
  const [tab, setTab] = useState<MobileTab>('home');
  const [showSettings, setShowSettings] = useState(false);
  const [lang, setLang] = useState<LangCode>('en');
  const [reminders24h, setReminders24h] = useState(true);
  const [calendarDoctorId, setCalendarDoctorId] = useState('all');
  const [bookingOpen, setBookingOpen] = useState(false);
  const [bookServiceId, setBookServiceId] = useState(data.services[0]?.id || '');
  const [bookDate, setBookDate] = useState(isoDate(1));
  const [bookTime, setBookTime] = useState('10:00');
  const [bookStatus, setBookStatus] = useState('');

  // Payment sheet
  const [payingInvoice, setPayingInvoice] = useState<Invoice | null>(null);
  const [payToast, setPayToast] = useState('');

  // WebSocket Consultation state
  const wsRef = useRef<WebSocket | null>(null);
  const [wsConnected, setWsConnected] = useState(false);
  const [micOn, setMicOn] = useState(true);
  const [camOn, setCamOn] = useState(true);
  const [chatInput, setChatInput] = useState('');
  const [chatMessages, setChatMessages] = useState<ChatMsg[]>([
    {
      id: 'init-1',
      sender: 'Dr. Layla Haddad',
      senderRole: 'doctor',
      text: 'Hello! Our live consultation room is connected. Share any symptoms or questions here anytime.',
      timestamp: new Date().toISOString(),
    },
  ]);

  const loadPatient = useCallback(async (bearer: string) => {
    const res = await fetch('/api/mobile/patient/me', {
      headers: { Authorization: `Bearer ${bearer}` },
    });
    if (res.ok) {
      const body = await res.json();
      setPatient(body.patient);
      setAppointments(body.appointments || []);
      setPrescriptions(body.prescriptions || []);
      setInvoices(body.invoices || []);
      setNotifications(body.notifications || []);
    }
  }, []);

  useEffect(() => {
    if (stage !== 'app' || !token) return;
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const ws = new WebSocket(`${protocol}//${window.location.host}/ws`);
    wsRef.current = ws;

    ws.onopen = () => {
      setWsConnected(true);
      ws.send(JSON.stringify({ type: 'join', room: 'telehealth', senderRole: 'patient' }));
    };

    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(String(event.data));
        if (msg.type === 'chat' && msg.text) {
          setChatMessages((prev) => [
            ...prev,
            {
              id: msg.id || String(Date.now()),
              sender: msg.sender || 'Clinician',
              senderRole: msg.senderRole || 'doctor',
              text: msg.text,
              timestamp: msg.timestamp || new Date().toISOString(),
            },
          ]);
        }
        if (msg.type === 'prescription_issued' || msg.type === 'appointments_updated') {
          loadPatient(token);
        }
      } catch {
        // ignore malformed message
      }
    };

    ws.onclose = () => setWsConnected(false);
    return () => {
      ws.close();
      wsRef.current = null;
    };
  }, [stage, token, loadPatient]);

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegError('');
    const res = await fetch('/api/mobile/otp/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: regName, mobile: regMobile }),
    });
    const body = await res.json();
    if (!res.ok) {
      setRegError(body.error || 'Could not send OTP.');
      return;
    }
    setOtpSent(true);
    setPreviewOtp(body.previewOtp);
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegError('');
    const res = await fetch('/api/mobile/otp/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mobile: regMobile, code: otpInput }),
    });
    const body = await res.json();
    if (!res.ok) {
      setRegError(body.error || 'Invalid OTP code.');
      return;
    }
    setToken(body.token);
    await loadPatient(body.token);
    setStage('app');
  };

  const handleQuickBook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!patient) return;
    const srv = data.services.find((s) => s.id === bookServiceId) || data.services[0];
    const docId = srv.availableDoctorIds[0] || data.doctors[0].id;
    const res = await fetch('/api/appointments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        doctorId: docId,
        serviceId: srv.id,
        date: bookDate,
        time: bookTime,
        patientName: patient.fullName,
        patientMobile: patient.mobile,
        patientEmail: patient.email,
        source: 'Mobile App',
      }),
    });
    const body = await res.json();
    if (!res.ok) {
      setBookStatus(body.error || 'Time unavailable.');
      return;
    }
    setBookStatus(`Confirmed · Ref ${body.appointment.confirmationLog?.referenceCode}`);
    await loadPatient(token);
    onBookingCreated();
    setTimeout(() => {
      setBookingOpen(false);
      setBookStatus('');
    }, 1500);
  };

  const handlePayInvoice = async (method: 'Apple Pay' | 'Google Pay' | 'Card') => {
    if (!payingInvoice || !token) return;
    const res = await fetch('/api/mobile/payments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ invoiceId: payingInvoice.id, method }),
    });
    if (res.ok) {
      setPayToast(`Paid $${payingInvoice.total.toFixed(2)} via ${method}`);
      setPayingInvoice(null);
      await loadPatient(token);
      setTimeout(() => setPayToast(''), 3000);
    }
  };

  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim() || !wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return;
    wsRef.current.send(
      JSON.stringify({
        type: 'chat',
        sender: patient?.fullName || 'Patient',
        senderRole: 'patient',
        text: chatInput.trim(),
      }),
    );
    setChatInput('');
  };

  const t = COPY[lang];
  const monthDays = useMemo(() => Array.from({ length: 28 }, (_, i) => i + 1), []);
  const pendingInvoices = invoices.filter((i) => i.status === 'Pending');
  const filteredSlots = useMemo(() => {
    if (calendarDoctorId === 'all') return data.bookedSlots;
    return data.bookedSlots.filter((b) => b.doctorId === calendarDoctorId);
  }, [data.bookedSlots, calendarDoctorId]);

  return (
    <div className="min-h-screen bg-[#F2F1EC] text-[#1C2423] py-6 px-4 sm:px-8">
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <button
            type="button"
            onClick={onBackToWebsite}
            className="inline-flex items-center gap-2 text-sm font-medium text-[#134E4A] hover:underline"
          >
            <ArrowLeft className="h-4 w-4" /> Back to Clinic Website
          </button>
          <span className="inline-flex items-center gap-2 text-xs text-[#5A6562]">
            <Smartphone className="h-4 w-4 text-[#134E4A]" />
            TrustCare Patient App · iOS &amp; Android Companion
          </span>
        </div>

        <div className="grid gap-10 lg:grid-cols-12 items-start">
          {/* Desktop Context Column */}
          <div className="lg:col-span-5 space-y-6 lg:pt-8">
            <h1 className="font-serif text-3xl sm:text-4xl text-[#1C2423] leading-tight">
              Your clinic pocket companion, synced live with the front desk.
            </h1>
            <p className="text-sm leading-6 text-[#5A6562]">
              Walk through the complete patient mobile experience—from 3-slide onboarding and OTP
              sign-in to live WebSocket video consultations, e-prescriptions, doctor-filtered
              calendars, and mobile wallet payments.
            </p>
            <div className="space-y-3 border-t border-[#E4E2DA] pt-5 text-xs text-[#5A6562]">
              <p>
                <strong className="text-[#1C2423]">Live Sync:</strong> Bookings placed inside the
                phone immediately appear on the clinic Admin Calendar and block slots on the website.
              </p>
              <p>
                <strong className="text-[#1C2423]">Real WebSocket Room:</strong> Consultations
                connect over <span className="font-mono">/ws</span> for instant messaging, audio/video
                controls, and live e-prescription pushes.
              </p>
              <p>
                <strong className="text-[#1C2423]">Quick Navigation:</strong>{' '}
                <button
                  type="button"
                  onClick={() => setStage('onboarding')}
                  className="text-[#134E4A] underline"
                >
                  Onboarding
                </button>{' '}
                ·{' '}
                <button
                  type="button"
                  onClick={() => setStage('register')}
                  className="text-[#134E4A] underline"
                >
                  OTP Sign-Up
                </button>
              </p>
            </div>
          </div>

          {/* Mobile Device Frame */}
          <div className="lg:col-span-7 flex justify-center">
            <div className="relative w-full max-w-[390px] h-[760px] rounded-[42px] border-[10px] border-[#1C2423] bg-white shadow-2xl overflow-hidden flex flex-col">
              {/* Notch bar */}
              <div className="flex items-center justify-between px-6 pt-3 pb-2 text-[11px] font-mono text-[#1C2423] bg-[#FAFAF8] border-b border-[#E4E2DA] shrink-0">
                <span>09:41</span>
                <span className="h-4 w-20 rounded-full bg-[#1C2423]" aria-hidden="true" />
                <span>5G</span>
              </div>

              {/* STAGE 1: ONBOARDING */}
              {stage === 'onboarding' && (
                <div className="flex-1 flex flex-col justify-between p-7 bg-[#FAFAF8]">
                  <div className="text-right">
                    <button
                      type="button"
                      onClick={() => setStage('register')}
                      className="text-xs font-medium text-[#5A6562] hover:text-[#1C2423]"
                    >
                      Skip
                    </button>
                  </div>
                  <div className="space-y-5">
                    <div className="h-48 w-full overflow-hidden rounded-2xl border border-[#E4E2DA]">
                      <img
                        src={
                          slideIndex === 0
                            ? '/src/assets/images/hero_clinic_arab_reception_1798110246542.jpg'
                            : slideIndex === 1
                              ? '/src/assets/images/doctor_arab_female_cmo_1798110246871.jpg'
                              : '/src/assets/images/clinic_arab_consultation_1798110247753.jpg'
                        }
                        alt={ONBOARDING_SLIDES[slideIndex].title}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover object-top"
                      />
                    </div>
                    <h2 className="font-serif text-2xl text-[#1C2423] leading-snug">
                      {ONBOARDING_SLIDES[slideIndex].title}
                    </h2>
                    <p className="text-sm leading-6 text-[#5A6562]">
                      {ONBOARDING_SLIDES[slideIndex].body}
                    </p>
                    <div className="flex gap-1.5 pt-2">
                      {ONBOARDING_SLIDES.map((_, i) => (
                        <button
                          key={i}
                          type="button"
                          aria-label={`Slide ${i + 1}`}
                          onClick={() => setSlideIndex(i)}
                          className={`h-1.5 rounded-full transition-all ${
                            slideIndex === i ? 'w-7 bg-[#134E4A]' : 'w-2 bg-[#E4E2DA]'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (slideIndex < ONBOARDING_SLIDES.length - 1) {
                        setSlideIndex((s) => s + 1);
                      } else {
                        setStage('register');
                      }
                    }}
                    className="w-full h-12 rounded-xl bg-[#134E4A] text-sm font-medium text-white hover:bg-[#0F3D3A] transition-colors"
                  >
                    {slideIndex < ONBOARDING_SLIDES.length - 1 ? 'Next' : 'Get Started'}
                  </button>
                </div>
              )}

              {/* STAGE 2: OTP REGISTRATION */}
              {stage === 'register' && (
                <div className="flex-1 flex flex-col justify-between p-7 bg-white">
                  <div className="space-y-4 mt-4">
                    <p className="font-serif text-2xl text-[#1C2423]">Patient Registration</p>
                    <p className="text-xs leading-5 text-[#5A6562]">
                      Enter your name and mobile number to receive a 6-digit verification code and
                      access your clinical profile.
                    </p>
                    {regError && (
                      <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
                        {regError}
                      </div>
                    )}
                    {!otpSent ? (
                      <form onSubmit={handleSendOtp} className="space-y-4 pt-2">
                        <label className="block space-y-1">
                          <span className="text-xs font-medium">Full Name</span>
                          <input
                            required
                            value={regName}
                            onChange={(e) => setRegName(e.target.value)}
                            placeholder="Claire Henderson"
                            className="w-full h-11 rounded-xl border border-[#E4E2DA] px-3.5 text-sm"
                          />
                        </label>
                        <label className="block space-y-1">
                          <span className="text-xs font-medium">Mobile Number</span>
                          <input
                            required
                            type="tel"
                            value={regMobile}
                            onChange={(e) => setRegMobile(e.target.value)}
                            placeholder="+1 (415) 555-0142"
                            className="w-full h-11 rounded-xl border border-[#E4E2DA] px-3.5 text-sm"
                          />
                        </label>
                        <button
                          type="submit"
                          className="w-full h-12 rounded-xl bg-[#134E4A] text-sm font-medium text-white"
                        >
                          Send Verification Code
                        </button>
                      </form>
                    ) : (
                      <form onSubmit={handleVerifyOtp} className="space-y-4 pt-2">
                        <div className="rounded-xl border border-[#E4E2DA] bg-[#E6EFED]/50 p-3 text-xs text-[#1C2423]">
                          Preview SMS Code: <strong className="font-mono text-sm">{previewOtp}</strong>
                        </div>
                        <label className="block space-y-1">
                          <span className="text-xs font-medium">6-Digit OTP Code</span>
                          <input
                            required
                            maxLength={6}
                            value={otpInput}
                            onChange={(e) => setOtpInput(e.target.value)}
                            placeholder="Enter 6 digits"
                            className="w-full h-11 rounded-xl border border-[#E4E2DA] px-3.5 text-sm font-mono tracking-widest text-center"
                          />
                        </label>
                        <button
                          type="submit"
                          className="w-full h-12 rounded-xl bg-[#134E4A] text-sm font-medium text-white"
                        >
                          Verify &amp; Open App
                        </button>
                        <button
                          type="button"
                          onClick={() => setOtpSent(false)}
                          className="w-full text-xs text-[#5A6562] hover:text-[#1C2423]"
                        >
                          Change mobile number
                        </button>
                      </form>
                    )}
                  </div>
                  <p className="text-[11px] text-[#5A6562] text-center">
                    Secured with signed session tokens. Try +1 (415) 555-0142 to view seeded history.
                  </p>
                </div>
              )}

              {/* STAGE 3: MAIN MOBILE APP */}
              {stage === 'app' && (
                <>
                  <div className="flex-1 overflow-y-auto bg-[#FAFAF8] p-4 space-y-4">
                    {payToast && (
                      <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs text-emerald-900">
                        {payToast}
                      </div>
                    )}

                    {/* HOME */}
                    {tab === 'home' && !showSettings && (
                      <div className="space-y-4">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-xs text-[#5A6562]">{t.greeting}</p>
                            <h2 className="font-serif text-xl text-[#1C2423]">
                              {patient?.fullName}
                            </h2>
                          </div>
                          <button
                            type="button"
                            onClick={() => setShowSettings(true)}
                            aria-label="Settings"
                            className="flex h-11 w-11 items-center justify-center rounded-full border border-[#E4E2DA] bg-white text-[#1C2423]"
                          >
                            <Settings className="h-4 w-4" />
                          </button>
                        </div>

                        <div className="rounded-2xl bg-[#134E4A] p-5 text-white space-y-3">
                          <p className="text-xs text-white/80">{t.nextSlot}</p>
                          <p className="font-mono text-xl tabular-nums">
                            {nextSlot ? `${nextSlot.formattedDate} · ${nextSlot.time}` : 'Tomorrow · 09:30'}
                          </p>
                          <p className="text-xs text-white/85">{nextSlot?.doctorName || 'Dr. Layla Haddad'}</p>
                          <button
                            type="button"
                            onClick={() => setBookingOpen(true)}
                            className="w-full h-11 rounded-xl bg-white text-sm font-medium text-[#134E4A]"
                          >
                            {t.bookNow}
                          </button>
                        </div>

                        {pendingInvoices.length > 0 && (
                          <div className="rounded-2xl border border-[#E4E2DA] bg-white p-4 flex items-center justify-between gap-3">
                            <div>
                              <p className="text-xs text-[#5A6562]">Open Balance</p>
                              <p className="font-mono text-base font-medium tabular-nums">
                                ${pendingInvoices[0].total.toFixed(2)}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => setPayingInvoice(pendingInvoices[0])}
                              className="rounded-lg bg-[#134E4A] px-3.5 py-2 text-xs font-medium text-white"
                            >
                              {t.payNow}
                            </button>
                          </div>
                        )}

                        <div className="space-y-2.5">
                          <h3 className="text-xs font-semibold text-[#1C2423]">{t.announcements}</h3>
                          {data.announcements.map((a) => (
                            <div key={a.id} className="rounded-2xl border border-[#E4E2DA] bg-white p-4">
                              <p className="text-[11px] text-[#134E4A] font-medium">
                                {a.category} · {a.date}
                              </p>
                              <p className="text-sm font-semibold text-[#1C2423] mt-0.5">{a.title}</p>
                              <p className="text-xs text-[#5A6562] mt-1 leading-5">{a.body}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* CALENDAR */}
                    {tab === 'calendar' && !showSettings && (
                      <div className="space-y-4">
                        <h2 className="font-serif text-xl text-[#1C2423]">Monthly Schedule</h2>
                        <select
                          value={calendarDoctorId}
                          onChange={(e) => setCalendarDoctorId(e.target.value)}
                          className="w-full h-11 rounded-xl border border-[#E4E2DA] bg-white px-3 text-xs"
                        >
                          <option value="all">All Clinicians</option>
                          {data.doctors.map((d) => (
                            <option key={d.id} value={d.id}>{d.name} · {d.specialty}</option>
                          ))}
                        </select>
                        <div className="grid grid-cols-7 gap-1 rounded-2xl border border-[#E4E2DA] bg-white p-3 text-center text-xs">
                          {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((wd, i) => (
                            <span key={i} className="text-[10px] text-[#5A6562] py-1">{wd}</span>
                          ))}
                          {monthDays.map((dNum) => {
                            const hasBooking = filteredSlots.some((s) => Number(s.date.slice(8, 10)) === dNum);
                            return (
                              <button
                                key={dNum}
                                type="button"
                                onClick={() => setBookingOpen(true)}
                                className={`h-9 rounded-lg font-mono text-xs tabular-nums ${
                                  hasBooking
                                    ? 'bg-[#E6EFED] text-[#134E4A] font-medium'
                                    : 'hover:bg-[#FAFAF8] text-[#1C2423]'
                                }`}
                              >
                                {dNum}
                              </button>
                            );
                          })}
                        </div>
                        <button
                          type="button"
                          onClick={() => setBookingOpen(true)}
                          className="w-full h-11 rounded-xl bg-[#134E4A] text-sm font-medium text-white"
                        >
                          Book Appointment
                        </button>
                        <div className="space-y-2">
                          <h3 className="text-xs font-semibold text-[#1C2423]">Your Appointments</h3>
                          {appointments.map((apt) => (
                            <div key={apt.id} className="rounded-xl border border-[#E4E2DA] bg-white p-3 text-xs">
                              <p className="font-semibold text-[#1C2423]">{apt.serviceName}</p>
                              <p className="text-[#5A6562] mt-0.5">
                                {apt.doctorName} · {apt.date} {apt.time} · {apt.status}
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* LIVE CONSULTATION (WEBSOCKET) */}
                    {tab === 'consult' && !showSettings && (
                      <div className="flex flex-col h-full space-y-3">
                        <div className="flex items-center justify-between">
                          <h2 className="font-serif text-lg text-[#1C2423]">Video Consultation</h2>
                          <span className="text-[11px] text-[#5A6562]">
                            {wsConnected ? 'Live WebSocket' : 'Reconnecting'}
                          </span>
                        </div>
                        <div className="relative h-44 w-full overflow-hidden rounded-2xl bg-[#1C2423]">
                          <img
                            src="/src/assets/images/doctor_arab_female_cmo_1798110246871.jpg"
                            alt="Dr. Layla Haddad video stream"
                            referrerPolicy="no-referrer"
                            className={`h-full w-full object-cover object-top transition-opacity ${
                              camOn ? 'opacity-100' : 'opacity-20'
                            }`}
                          />
                          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-2">
                            <button
                              type="button"
                              onClick={() => setMicOn((v) => !v)}
                              aria-label="Toggle microphone"
                              className="flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-[#1C2423]"
                            >
                              {micOn ? <Mic className="h-4 w-4" /> : <MicOff className="h-4 w-4 text-red-700" />}
                            </button>
                            <button
                              type="button"
                              onClick={() => setCamOn((v) => !v)}
                              aria-label="Toggle camera"
                              className="flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-[#1C2423]"
                            >
                              {camOn ? <Video className="h-4 w-4" /> : <VideoOff className="h-4 w-4 text-red-700" />}
                            </button>
                            <button
                              type="button"
                              onClick={() => setTab('home')}
                              aria-label="Leave call"
                              className="flex h-10 w-10 items-center justify-center rounded-full bg-red-600 text-white"
                            >
                              <PhoneOff className="h-4 w-4" />
                            </button>
                          </div>
                        </div>

                        <div className="flex-1 min-h-[180px] max-h-[240px] overflow-y-auto rounded-2xl border border-[#E4E2DA] bg-white p-3 space-y-2">
                          {chatMessages.map((m) => (
                            <div
                              key={m.id}
                              className={`rounded-xl px-3 py-2 text-xs max-w-[85%] ${
                                m.senderRole === 'patient'
                                  ? 'ml-auto bg-[#134E4A] text-white'
                                  : 'bg-[#F2F1EC] text-[#1C2423]'
                              }`}
                            >
                              <p className="text-[10px] opacity-75 mb-0.5">{m.sender}</p>
                              <p>{m.text}</p>
                            </div>
                          ))}
                        </div>

                        <form onSubmit={handleSendChat} className="flex gap-2">
                          <input
                            value={chatInput}
                            onChange={(e) => setChatInput(e.target.value)}
                            placeholder="Message clinician..."
                            className="flex-1 h-11 rounded-xl border border-[#E4E2DA] bg-white px-3 text-xs"
                          />
                          <button
                            type="submit"
                            aria-label="Send message"
                            className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#134E4A] text-white"
                          >
                            <Send className="h-4 w-4" />
                          </button>
                        </form>
                      </div>
                    )}

                    {/* NOTIFICATIONS */}
                    {tab === 'notifications' && !showSettings && (
                      <div className="space-y-3">
                        <h2 className="font-serif text-xl text-[#1C2423]">Notifications</h2>
                        {notifications.map((n) => (
                          <div key={n.id} className="rounded-2xl border border-[#E4E2DA] bg-white p-4">
                            <p className="text-[11px] font-medium text-[#134E4A] capitalize">{n.type}</p>
                            <p className="text-sm font-semibold text-[#1C2423] mt-0.5">{n.title}</p>
                            <p className="text-xs text-[#5A6562] mt-1">{n.body}</p>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* PROFILE & E-PRESCRIPTIONS */}
                    {tab === 'profile' && !showSettings && (
                      <div className="space-y-4">
                        <div className="flex items-center justify-between">
                          <h2 className="font-serif text-xl text-[#1C2423]">Patient Profile</h2>
                          <button
                            type="button"
                            onClick={() => setShowSettings(true)}
                            className="text-xs font-medium text-[#134E4A]"
                          >
                            Settings
                          </button>
                        </div>
                        <div className="rounded-2xl border border-[#E4E2DA] bg-white p-4 text-xs space-y-1.5">
                          <p className="font-semibold text-sm text-[#1C2423]">{patient?.fullName}</p>
                          <p className="text-[#5A6562]">{patient?.mobile} · {patient?.insuranceProvider}</p>
                          <p className="text-[#5A6562]">
                            Blood Group: {patient?.bloodGroup} · Allergies: {patient?.allergies.join(', ')}
                          </p>
                        </div>
                        <div className="space-y-2">
                          <h3 className="text-xs font-semibold text-[#1C2423]">E-Prescriptions</h3>
                          {prescriptions.map((rx) => (
                            <div key={rx.id} className="rounded-xl border border-[#E4E2DA] bg-white p-3 text-xs">
                              <p className="font-semibold text-[#1C2423]">{rx.medication} · {rx.dosage}</p>
                              <p className="text-[#5A6562] mt-0.5">{rx.frequency} · {rx.doctorName}</p>
                            </div>
                          ))}
                          {prescriptions.length === 0 && (
                            <p className="text-xs text-[#5A6562]">No prescriptions issued yet.</p>
                          )}
                        </div>
                        <div className="space-y-2">
                          <h3 className="text-xs font-semibold text-[#1C2423]">Billing &amp; Wallets</h3>
                          {invoices.map((inv) => (
                            <div key={inv.id} className="rounded-xl border border-[#E4E2DA] bg-white p-3 flex items-center justify-between text-xs">
                              <div>
                                <p className="font-mono text-[#1C2423]">{inv.invoiceNumber}</p>
                                <p className="text-[#5A6562]">${inv.total.toFixed(2)} · {inv.status}</p>
                              </div>
                              {inv.status === 'Pending' ? (
                                <button
                                  type="button"
                                  onClick={() => setPayingInvoice(inv)}
                                  className="rounded-lg bg-[#134E4A] px-3 py-1.5 text-white font-medium"
                                >
                                  Pay
                                </button>
                              ) : (
                                <Check className="h-4 w-4 text-emerald-700" />
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* SETTINGS */}
                    {showSettings && (
                      <div className="space-y-4">
                        <div className="flex items-center justify-between">
                          <h2 className="font-serif text-xl text-[#1C2423]">Settings</h2>
                          <button
                            type="button"
                            onClick={() => setShowSettings(false)}
                            className="text-xs text-[#134E4A] font-medium"
                          >
                            Done
                          </button>
                        </div>
                        <div className="rounded-2xl border border-[#E4E2DA] bg-white p-4 space-y-4 text-sm">
                          <label className="block space-y-1.5">
                            <span className="text-xs font-medium text-[#1C2423]">Language</span>
                            <select
                              value={lang}
                              onChange={(e) => setLang(e.target.value as LangCode)}
                              className="w-full h-11 rounded-xl border border-[#E4E2DA] bg-white px-3 text-sm"
                            >
                              <option value="en">English</option>
                              <option value="es">Español</option>
                              <option value="fr">Français</option>
                            </select>
                          </label>
                          <label className="flex items-center justify-between py-2 border-t border-[#E4E2DA]">
                            <span className="text-xs font-medium">24-Hour Advance Reminders</span>
                            <input
                              type="checkbox"
                              checked={reminders24h}
                              onChange={(e) => setReminders24h(e.target.checked)}
                              className="h-4 w-4 accent-[#134E4A]"
                            />
                          </label>
                          <button
                            type="button"
                            onClick={() => {
                              setToken('');
                              setPatient(null);
                              setShowSettings(false);
                              setStage('register');
                            }}
                            className="w-full flex items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 py-2.5 text-xs font-medium text-red-700"
                          >
                            <LogOut className="h-3.5 w-3.5" /> {t.signOut}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Quick Mobile Booking Sheet */}
                  {bookingOpen && (
                    <div className="absolute inset-0 z-20 flex items-end bg-black/40">
                      <form
                        onSubmit={handleQuickBook}
                        className="w-full rounded-t-3xl bg-white p-5 space-y-3"
                      >
                        <div className="w-10 h-1 bg-[#E4E2DA] rounded-full mx-auto mb-1" />
                        <h3 className="font-serif text-lg text-[#1C2423]">Book Appointment</h3>
                        {bookStatus && <p className="text-xs text-[#134E4A] font-medium">{bookStatus}</p>}
                        <select
                          value={bookServiceId}
                          onChange={(e) => setBookServiceId(e.target.value)}
                          className="w-full h-11 rounded-xl border border-[#E4E2DA] bg-white px-3 text-xs"
                        >
                          {data.services.map((s) => (
                            <option key={s.id} value={s.id}>{s.name} (${s.price})</option>
                          ))}
                        </select>
                        <div className="grid grid-cols-2 gap-2">
                          <input
                            type="date"
                            value={bookDate}
                            onChange={(e) => setBookDate(e.target.value)}
                            className="h-11 rounded-xl border border-[#E4E2DA] px-3 text-xs"
                          />
                          <select
                            value={bookTime}
                            onChange={(e) => setBookTime(e.target.value)}
                            className="h-11 rounded-xl border border-[#E4E2DA] bg-white px-3 text-xs font-mono"
                          >
                            {data.timeSlots.map((slot) => (
                              <option key={slot} value={slot}>{slot}</option>
                            ))}
                          </select>
                        </div>
                        <div className="flex gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => setBookingOpen(false)}
                            className="flex-1 h-11 rounded-xl border border-[#E4E2DA] text-xs font-medium"
                          >
                            Cancel
                          </button>
                          <button
                            type="submit"
                            className="flex-1 h-11 rounded-xl bg-[#134E4A] text-xs font-medium text-white"
                          >
                            Confirm Booking
                          </button>
                        </div>
                      </form>
                    </div>
                  )}

                  {/* Payment Sheet (Apple Pay / Google Pay / Card) */}
                  {payingInvoice && (
                    <div className="absolute inset-0 z-20 flex items-end bg-black/40">
                      <div className="w-full rounded-t-3xl bg-white p-5 space-y-3">
                        <div className="w-10 h-1 bg-[#E4E2DA] rounded-full mx-auto mb-1" />
                        <h3 className="font-serif text-lg text-[#1C2423]">
                          Pay ${payingInvoice.total.toFixed(2)}
                        </h3>
                        <p className="text-xs text-[#5A6562]">{payingInvoice.invoiceNumber}</p>
                        <button
                          type="button"
                          onClick={() => handlePayInvoice('Apple Pay')}
                          className="w-full h-11 rounded-xl bg-black text-white text-sm font-medium"
                        >
                          Pay with Apple Pay
                        </button>
                        <button
                          type="button"
                          onClick={() => handlePayInvoice('Google Pay')}
                          className="w-full h-11 rounded-xl bg-[#1C2423] text-white text-sm font-medium"
                        >
                          Pay with Google Pay
                        </button>
                        <button
                          type="button"
                          onClick={() => handlePayInvoice('Card')}
                          className="w-full h-11 rounded-xl border border-[#E4E2DA] text-sm font-medium flex items-center justify-center gap-2"
                        >
                          <CreditCard className="h-4 w-4" /> Pay with Card
                        </button>
                        <button
                          type="button"
                          onClick={() => setPayingInvoice(null)}
                          className="w-full text-xs text-[#5A6562] py-1"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Bottom Tab Bar (5 tabs, >=44px height) */}
                  <nav className="grid grid-cols-5 h-16 border-t border-[#E4E2DA] bg-white shrink-0">
                    {(
                      [
                        ['home', 'Home', Home],
                        ['calendar', 'Calendar', Calendar],
                        ['consult', 'Consult', Video],
                        ['notifications', 'Alerts', Bell],
                        ['profile', 'Profile', User],
                      ] as const
                    ).map(([id, label, Icon]) => {
                      const active = tab === id && !showSettings;
                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() => {
                            setShowSettings(false);
                            setTab(id);
                          }}
                          className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium ${
                            active ? 'text-[#134E4A]' : 'text-[#5A6562]'
                          }`}
                        >
                          <Icon className="h-5 w-5" />
                          <span>{label}</span>
                        </button>
                      );
                    })}
                  </nav>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
