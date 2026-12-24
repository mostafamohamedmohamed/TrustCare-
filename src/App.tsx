import { useCallback, useEffect, useState } from 'react';
import AdminDashboard from './components/AdminDashboard';
import BookingWizard from './components/BookingWizard';
import ClinicWebsite from './components/ClinicWebsite';
import MobileAppView from './components/MobileAppView';
import PoliciesView from './components/PoliciesView';
import PreferencesBar from './components/PreferencesBar';
import SocialLiveChat from './components/SocialLiveChat';
import { PreferencesProvider } from './contexts/PreferencesContext';
import type { NextAvailableSlot, PublicClinicData } from './types/clinic';

type AppRoute = 'website' | 'admin' | 'mobile' | 'policies';

export default function App() {
  const [route, setRoute] = useState<AppRoute>('website');
  const [policyTab, setPolicyTab] = useState<'privacy' | 'terms' | 'refund'>('privacy');
  const [clinicData, setClinicData] = useState<PublicClinicData | null>(null);
  const [nextSlot, setNextSlot] = useState<NextAvailableSlot | null>(null);
  const [loadError, setLoadError] = useState('');
  const [wsVersion, setWsVersion] = useState(0);
  const [gmpQuotaExceeded, setGmpQuotaExceeded] = useState(false);

  // Booking modal state
  const [bookingOpen, setBookingOpen] = useState(false);
  const [bookingDefaults, setBookingDefaults] = useState<{
    doctorId?: string;
    serviceId?: string;
    date?: string;
    time?: string;
  }>({});

  const refreshPublic = useCallback(async () => {
    try {
      const [pubRes, nextRes] = await Promise.all([
        fetch('/api/clinic/public'),
        fetch('/api/clinic/next-available'),
      ]);
      if (!pubRes.ok) {
        setLoadError('Unable to load clinic details right now.');
        return;
      }
      setClinicData(await pubRes.json());
      if (nextRes.ok) {
        setNextSlot(await nextRes.json());
      }
      setLoadError('');
    } catch {
      setLoadError('Unable to connect to the clinic server.');
    }
  }, []);

  useEffect(() => {
    refreshPublic();
  }, [refreshPublic]);

  // Listen for Google Maps demo quota exhaustion
  useEffect(() => {
    const handler = () => setGmpQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', handler);
    return () => window.removeEventListener('gmp-quota-exceeded', handler);
  }, []);

  // Global WebSocket listener for real-time appointment updates across tabs
  useEffect(() => {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    let ws: WebSocket | null = null;
    try {
      ws = new WebSocket(`${protocol}//${window.location.host}/ws`);
      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(String(event.data));
          if (msg.type === 'appointments_updated' || msg.type === 'prescription_issued') {
            refreshPublic();
            setWsVersion((v) => v + 1);
          }
        } catch {
          // ignore malformed messages
        }
      };
    } catch {
      // ignore if socket unavailable
    }
    return () => {
      ws?.close();
    };
  }, [refreshPublic]);

  const handleOpenBooking = (opts?: {
    doctorId?: string;
    serviceId?: string;
    date?: string;
    time?: string;
  }) => {
    setBookingDefaults(opts || {});
    setBookingOpen(true);
  };

  if (loadError) {
    return (
      <PreferencesProvider>
        <div className="theme-root min-h-screen flex items-center justify-center bg-[#FAFAF8] p-6">
          <div className="max-w-md rounded-xl border border-[#E4E2DA] bg-white p-8 text-center space-y-4">
            <h1 className="font-serif text-2xl text-[#1C2423]">Alderwood Medical Clinic</h1>
            <p className="text-sm text-[#5A6562]">{loadError}</p>
            <button
              type="button"
              onClick={refreshPublic}
              className="rounded-lg bg-[#134E4A] px-5 py-2.5 text-sm font-medium text-white"
            >
              Try Again
            </button>
          </div>
          <PreferencesBar />
        </div>
      </PreferencesProvider>
    );
  }

  if (!clinicData) {
    return (
      <PreferencesProvider>
        <div className="theme-root min-h-screen flex items-center justify-center bg-[#FAFAF8] p-6">
          <p className="font-serif text-xl text-[#1C2423]">Loading Alderwood Medical Clinic...</p>
        </div>
      </PreferencesProvider>
    );
  }

  return (
    <PreferencesProvider>
      <div className="theme-root min-h-screen bg-[#FAFAF8] text-[#1C2423] transition-colors duration-200">
      {gmpQuotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}

      {route === 'website' && (
        <ClinicWebsite
          data={clinicData}
          nextSlot={nextSlot}
          onOpenBooking={handleOpenBooking}
          onOpenAdmin={() => {
            setRoute('admin');
            window.scrollTo({ top: 0 });
          }}
          onOpenMobile={() => {
            setRoute('mobile');
            window.scrollTo({ top: 0 });
          }}
          onOpenPolicies={(tab) => {
            setPolicyTab(tab);
            setRoute('policies');
            window.scrollTo({ top: 0 });
          }}
        />
      )}

      {route === 'admin' && (
        <AdminDashboard
          doctors={clinicData.doctors}
          onBackToWebsite={() => setRoute('website')}
          onDataChanged={refreshPublic}
          wsVersion={wsVersion}
        />
      )}

      {route === 'mobile' && (
        <MobileAppView
          data={clinicData}
          nextSlot={nextSlot}
          onBackToWebsite={() => setRoute('website')}
          onBookingCreated={() => {
            refreshPublic();
            setWsVersion((v) => v + 1);
          }}
        />
      )}

      {route === 'policies' && (
        <PoliciesView initialTab={policyTab} onBack={() => setRoute('website')} />
      )}

      <BookingWizard
        open={bookingOpen}
        onClose={() => setBookingOpen(false)}
        services={clinicData.services}
        doctors={clinicData.doctors}
        timeSlots={clinicData.timeSlots}
        bookedSlots={clinicData.bookedSlots}
        holidays={clinicData.holidays}
        initialDoctorId={bookingDefaults.doctorId}
        initialServiceId={bookingDefaults.serviceId}
        initialDate={bookingDefaults.date}
        initialTime={bookingDefaults.time}
        onBooked={() => {
          refreshPublic();
          setWsVersion((v) => v + 1);
        }}
      />

      <SocialLiveChat
        clinicName={clinicData.clinicName}
        phone={clinicData.phone}
        whatsapp={clinicData.whatsapp}
        onOpenBooking={() => handleOpenBooking()}
      />

      <PreferencesBar />
      </div>
    </PreferencesProvider>
  );
}
