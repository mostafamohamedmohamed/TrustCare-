import { useMemo, useState } from 'react';
import {
  Activity,
  ArrowRight,
  Baby,
  Calendar,
  Check,
  ChevronDown,
  Clock,
  FlaskConical,
  HeartPulse,
  MessageCircle,
  Phone,
  ShieldCheck,
  Sparkles,
  Star,
  Stethoscope,
  Video,
} from 'lucide-react';
import { usePreferences } from '../contexts/PreferencesContext';
import {
  AR_DOCTORS,
  AR_FAQS,
  AR_HOLIDAYS,
  AR_HOURS,
  AR_INSURANCE_PLAN,
  AR_REVIEWS,
  AR_SERVICES,
} from '../i18n/arabicData';
import { SPECIALTY_LABELS } from '../i18n/translations';
import type { ClinicService, NextAvailableSlot, PublicClinicData } from '../types/clinic';
import CarouselLite, { type CarouselLiteSlide } from './CarouselLite';
import CinematicArcSlider, { type ArcSlideItem } from './CinematicArcSlider';
import ClinicMap from './ClinicMap';
import FullPageSnapNav, { type SnapSectionItem } from './FullPageSnapNav';
import ParallaxScrollPro from './ParallaxScrollPro';
import PortfolioSlider, { type PortfolioSlideItem } from './PortfolioSlider';
import SocialFeedsHub from './SocialFeedsHub';
import TestimonialsLoopCarousel from './TestimonialsLoopCarousel';
import TrustCareLogo from './TrustCareLogo';
import { WebflowScrollTranslate, WebflowTranslate } from './WebflowTranslate';

interface ClinicWebsiteProps {
  data: PublicClinicData;
  nextSlot: NextAvailableSlot | null;
  onOpenBooking: (opts?: {
    doctorId?: string;
    serviceId?: string;
    date?: string;
    time?: string;
  }) => void;
  onOpenAdmin: () => void;
  onOpenMobile: () => void;
  onOpenPolicies: (tab: 'privacy' | 'terms' | 'refund') => void;
}

const SERVICE_ICONS = {
  stethoscope: Stethoscope,
  flask: FlaskConical,
  video: Video,
  baby: Baby,
  sparkles: Sparkles,
  heart: HeartPulse,
  shield: ShieldCheck,
  activity: Activity,
};

export default function ClinicWebsite({
  data,
  nextSlot,
  onOpenBooking,
  onOpenAdmin,
  onOpenMobile,
  onOpenPolicies,
}: ClinicWebsiteProps) {
  const { t, language, isRtl } = usePreferences();
  const [specialtyFilter, setSpecialtyFilter] = useState('All');
  const [openFaqId, setOpenFaqId] = useState<string>(data.faqs[0]?.id || '');
  const [contactName, setContactName] = useState('');
  const [contactMobile, setContactMobile] = useState('');
  const [contactMessage, setContactMessage] = useState('');
  const [contactState, setContactState] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const [contactError, setContactError] = useState('');

  const specialties = useMemo(
    () => ['All', ...Array.from(new Set(data.doctors.map((d) => d.specialty)))],
    [data.doctors],
  );

  const filteredDoctors = useMemo(
    () =>
      specialtyFilter === 'All'
        ? data.doctors
        : data.doctors.filter((d) => d.specialty === specialtyFilter),
    [data.doctors, specialtyFilter],
  );

  const snapSections = useMemo<SnapSectionItem[]>(
    () => [
      { id: 'hero', label: language === 'ar' ? 'الرئيسية' : language === 'fr' ? 'Accueil' : 'Home' },
      { id: 'services', label: t.navServices },
      { id: 'parallax', label: language === 'ar' ? 'أجواء العيادة' : language === 'fr' ? 'Architecture' : 'Sanctuary' },
      { id: 'team', label: t.navTeam },
      { id: 'gallery', label: language === 'ar' ? 'المعرض' : language === 'fr' ? 'Galerie' : 'Gallery' },
      { id: 'hours', label: t.operatingHours },
      { id: 'portfolio', label: t.portfolioSlider },
      { id: 'pricing', label: t.navPricing },
      { id: 'reviews', label: language === 'ar' ? 'التقييمات' : language === 'fr' ? 'Avis' : 'Reviews' },
      { id: 'about', label: t.navAbout },
      { id: 'arc-slider', label: t.cinematicArc },
      { id: 'social-feeds', label: language === 'ar' ? 'التواصل الاجتماعي' : language === 'fr' ? 'Réseaux' : 'Social Feeds' },
      { id: 'faq', label: language === 'ar' ? 'الأسئلة الشائعة' : 'FAQ' },
      { id: 'contact', label: t.navContact },
    ],
    [language, t],
  );

  const localizedReviews = useMemo(
    () =>
      language === 'ar'
        ? data.reviews.map((rev) => ({ ...rev, ...(AR_REVIEWS[rev.id] || {}) }))
        : data.reviews,
    [data.reviews, language],
  );

  const carouselSlides = useMemo<CarouselLiteSlide[]>(
    () => [
      {
        id: 'gal-reception',
        image: '/src/assets/images/hero_clinic_arab_reception_1798110246542.jpg',
        kicker: language === 'ar' ? 'الجناح الرئيسي' : 'Main Pavilion',
        title:
          language === 'ar'
            ? 'صالة الاستقبال المضاءة طبيعياً'
            : 'Daylit Reception & Patient Lounge',
        subtitle:
          language === 'ar'
            ? 'تصميم هادئ من الحجر الجيري الدافئ بدلاً من غرف الانتظار الصاخبة.'
            : 'Warm limestone interiors designed to replace noisy waiting rooms.',
        objectPosition: 'center center',
      },
      {
        id: 'gal-suite',
        image: '/src/assets/images/clinic_arab_consultation_1798110247753.jpg',
        kicker: language === 'ar' ? 'رعاية خاصة' : 'Private Care',
        title:
          language === 'ar' ? 'جناح الاستشارات المعزول صوتياً' : 'Acoustic Consultation Suite',
        subtitle:
          language === 'ar'
            ? 'غرف خاصة مجهّزة لحوارات تشخيصية هادئة وسرّية.'
            : 'Confidential rooms equipped for unhurried diagnostic conversations.',
        objectPosition: 'center center',
      },
      ...data.doctors.map((doc) => {
        const arDoc = language === 'ar' ? AR_DOCTORS[doc.id] : undefined;
        return {
          id: `gal-${doc.id}`,
          image: doc.photo,
          kicker: `${arDoc?.specialty || doc.specialty} · ${doc.experienceYears} ${
            language === 'ar' ? 'عاماً' : 'yrs'
          }`,
          title: arDoc?.name || doc.name,
          subtitle: arDoc?.credentials || doc.credentials,
          objectPosition: 'center top',
        };
      }),
    ],
    [data.doctors, language],
  );

  const portfolioItems = useMemo<PortfolioSlideItem[]>(
    () =>
      language === 'ar'
        ? [
            {
              id: 'pf-primary',
              department: 'الرعاية الأولية',
              title: 'طب باطني متأنٍّ وخطط وقائية شاملة',
              summary:
                'فحوصات سنوية متكاملة، ومتابعة دقيقة للمؤشرات الحيوية، وإحالات طبية منسّقة بإشراف مباشر من د. ليلى حداد.',
              metricLabel: 'تقييم المرضى',
              metricValue: '4.9 / 5.0',
              duration: '60 دقيقة',
              fee: 290,
              image: '/src/assets/images/doctor_arab_female_cmo_1798110246871.jpg',
              objectPosition: 'center top',
              doctorId: 'doc-jenkins',
              serviceId: 'srv-executive',
            },
            {
              id: 'pf-cardio',
              department: 'أمراض القلب',
              title: 'فحص القلب الوقائي وتخطيط القلب (ECG)',
              summary:
                'تقييم مبكّر لمخاطر القلب والأوعية الدموية، وضبط ضغط الدم، وقراءة تخطيط القلب 12 مسرى بوضوح خلال زيارتك.',
              metricLabel: 'صدور التحاليل',
              metricValue: '24 ساعة',
              duration: '45 دقيقة',
              fee: 240,
              image: '/src/assets/images/doctor_arab_male_cardio_1798110246256.jpg',
              objectPosition: 'center top',
              doctorId: 'doc-tanaka',
              serviceId: 'srv-cardio',
            },
            {
              id: 'pf-pediatrics',
              department: 'طب الأطفال',
              title: 'رعاية هادئة لحديثي الولادة والأطفال والمراهقين',
              summary:
                'فحوصات النمو والتطور، وجداول التطعيمات، والفحوصات المدرسية، ومواعيد الحالات الطارئة في نفس اليوم لراحة العائلة.',
              metricLabel: 'رضا الأهالي',
              metricValue: '5.0 / 5.0',
              duration: '35 دقيقة',
              fee: 135,
              image: '/src/assets/images/doctor_arab_female_pediatric_1798110246249.jpg',
              objectPosition: 'center top',
              doctorId: 'doc-roberts',
              serviceId: 'srv-pediatrics',
            },
            {
              id: 'pf-dental',
              department: 'طب الأسنان',
              title: 'تبييض الأسنان الآمن وتجميل الابتسامة',
              summary:
                'تفتيح طبي بإشراف الطبيب مع حماية معدنية مقلّلة للحساسية ومعايرة للون الطبيعي خلال جلسة واحدة مريحة.',
              metricLabel: 'متوسط الجلسة',
              metricValue: '60 دقيقة',
              duration: '60 دقيقة',
              fee: 340,
              image: '/src/assets/images/doctor_arab_male_dental_1798110247366.jpg',
              objectPosition: 'center top',
              doctorId: 'doc-turner',
              serviceId: 'srv-whitening',
            },
            {
              id: 'pf-suites',
              department: 'أجنحة العيادة',
              title: 'غرف خاصة عازلة للصوت وتشخيص فوري',
              summary:
                'مختبر متكامل لسحب العينات، وصالات هادئة، ومتابعة مرئية عن بُعد تتزامن مباشرة مع تطبيق المرضى.',
              metricLabel: 'إتاحة في نفس اليوم',
              metricValue: '94%',
              duration: '30 دقيقة',
              fee: 120,
              image: '/src/assets/images/clinic_arab_consultation_1798110247753.jpg',
              objectPosition: 'center center',
              doctorId: 'doc-jenkins',
              serviceId: 'srv-general',
            },
          ]
        : [
            {
              id: 'pf-primary',
              department: 'Primary Care',
              title: 'Unhurried Internal Medicine & Preventive Plans',
              summary:
                'Comprehensive annual screenings, longitudinal biomarker tracking, and coordinated referrals managed directly by Dr. Layla Haddad.',
              metricLabel: 'Patient Rating',
              metricValue: '4.9 / 5.0',
              duration: '60 min',
              fee: 290,
              image: '/src/assets/images/doctor_arab_female_cmo_1798110246871.jpg',
              objectPosition: 'center top',
              doctorId: 'doc-jenkins',
              serviceId: 'srv-executive',
            },
            {
              id: 'pf-cardio',
              department: 'Cardiology',
              title: 'Preventive Heart Screening & Resting ECG',
              summary:
                'Early cardiovascular risk profiling, blood pressure optimization, and 12-lead ECG interpretation delivered clearly during your visit.',
              metricLabel: 'Lab Turnaround',
              metricValue: '24 hrs',
              duration: '45 min',
              fee: 240,
              image: '/src/assets/images/doctor_arab_male_cardio_1798110246256.jpg',
              objectPosition: 'center top',
              doctorId: 'doc-tanaka',
              serviceId: 'srv-cardio',
            },
            {
              id: 'pf-pediatrics',
              department: 'Pediatrics',
              title: 'Calm Newborn, Childhood & Teen Wellness',
              summary:
                'Developmental exams, immunization scheduling, school physicals, and same-day sick care designed to keep families comfortable.',
              metricLabel: 'Parent Satisfaction',
              metricValue: '5.0 / 5.0',
              duration: '35 min',
              fee: 135,
              image: '/src/assets/images/doctor_arab_female_pediatric_1798110246249.jpg',
              objectPosition: 'center top',
              doctorId: 'doc-roberts',
              serviceId: 'srv-pediatrics',
            },
            {
              id: 'pf-dental',
              department: 'Dental',
              title: 'Enamel-Safe Teeth Whitening & Aesthetics',
              summary:
                'Clinician-supervised brightening with desensitizing mineral protection and natural-shade calibration in one studio visit.',
              metricLabel: 'Average Visit',
              metricValue: '60 min',
              duration: '60 min',
              fee: 340,
              image: '/src/assets/images/doctor_arab_male_dental_1798110247366.jpg',
              objectPosition: 'center top',
              doctorId: 'doc-turner',
              serviceId: 'srv-whitening',
            },
            {
              id: 'pf-suites',
              department: 'Clinic Suites',
              title: 'Acoustic Private Rooms & Same-Day Diagnostics',
              summary:
                'Integrated blood draw labs, quiet private lounges, and direct telehealth follow-up syncing straight to the mobile companion app.',
              metricLabel: 'Same-Day Access',
              metricValue: '94%',
              duration: '30 min',
              fee: 120,
              image: '/src/assets/images/clinic_arab_consultation_1798110247753.jpg',
              objectPosition: 'center center',
              doctorId: 'doc-jenkins',
              serviceId: 'srv-general',
            },
          ],
    [language],
  );

  const arcSlides = useMemo<ArcSlideItem[]>(
    () =>
      language === 'ar'
        ? [
            {
              id: 'arc-pavilion',
              image: '/src/assets/images/hero_clinic_arab_reception_1798110246542.jpg',
              kicker: 'التصميم المعماري · 01',
              title: 'الجناح الرئيسي المضاء طبيعياً',
              description:
                'أرضيات حجرية هادئة، وتكسية خشبية عمودية، وضوء طبيعي موزّع بدلاً من صالات الانتظار التقليدية.',
              ctaLabel: 'احجز زيارة للعيادة',
              objectPosition: 'center center',
            },
            {
              id: 'arc-jenkins',
              image: '/src/assets/images/doctor_arab_female_cmo_1798110246871.jpg',
              kicker: 'الطب الباطني · 18 عاماً',
              title: 'د. ليلى حداد',
              description:
                'كبيرة الأطباء المتخصصة في الطب الوقائي، ومراجعة المؤشرات الحيوية، والرعاية الأولية المتأنّية.',
              ctaLabel: 'احجز مع د. حداد',
              objectPosition: 'center top',
              doctorId: 'doc-jenkins',
              serviceId: 'srv-general',
            },
            {
              id: 'arc-tanaka',
              image: '/src/assets/images/doctor_arab_male_cardio_1798110246256.jpg',
              kicker: 'أمراض القلب · 16 عاماً',
              title: 'د. طارق المنصور',
              description:
                'استشاري أمراض القلب الوقائية يقدّم فحص تخطيط القلب 12 مسرى وبرامج متابعة صحة الأيض.',
              ctaLabel: 'احجز فحص القلب',
              objectPosition: 'center top',
              doctorId: 'doc-tanaka',
              serviceId: 'srv-cardio',
            },
            {
              id: 'arc-roberts',
              image: '/src/assets/images/doctor_arab_female_pediatric_1798110246249.jpg',
              kicker: 'طب الأطفال · 12 عاماً',
              title: 'د. نادية كريم',
              description:
                'رعاية متأنّية لحديثي الولادة والأطفال والمراهقين ضمن جناح عائلي هادئ ومطمئن.',
              ctaLabel: 'احجز زيارة أطفال',
              objectPosition: 'center top',
              doctorId: 'doc-roberts',
              serviceId: 'srv-pediatrics',
            },
            {
              id: 'arc-turner',
              image: '/src/assets/images/doctor_arab_male_dental_1798110247366.jpg',
              kicker: 'تجميل الأسنان · 14 عاماً',
              title: 'د. رامي خوري',
              description:
                'طب أسنان ترميمي محافظ وتبييض آمن على المينا بدرجات طبيعية متوازنة.',
              ctaLabel: 'احجز استشارة أسنان',
              objectPosition: 'center top',
              doctorId: 'doc-turner',
              serviceId: 'srv-whitening',
            },
            {
              id: 'arc-suite',
              image: '/src/assets/images/clinic_arab_consultation_1798110247753.jpg',
              kicker: 'رعاية خاصة · 06',
              title: 'جناح الاستشارات العازل للصوت',
              description:
                'أجنحة خاصة معزولة صوتياً مصمّمة للتشخيصات السرّية والاستشارات العائلية الهادئة.',
              ctaLabel: 'احجز استشارة',
              objectPosition: 'center center',
            },
          ]
        : [
            {
              id: 'arc-pavilion',
              image: '/src/assets/images/hero_clinic_arab_reception_1798110246542.jpg',
              kicker: 'Architecture · 01',
              title: 'Daylit Main Pavilion',
              description:
                'Calm limestone floors, vertical oak millwork, and diffused daylight replace clinical waiting rooms.',
              ctaLabel: 'Book Clinic Tour & Visit',
              objectPosition: 'center center',
            },
            {
              id: 'arc-jenkins',
              image: '/src/assets/images/doctor_arab_female_cmo_1798110246871.jpg',
              kicker: 'Internal Medicine · 18 yrs',
              title: 'Dr. Layla Haddad',
              description:
                'Chief Medical Officer focused on preventive medicine, biomarker reviews, and unhurried primary care.',
              ctaLabel: 'Book with Dr. Haddad',
              objectPosition: 'center top',
              doctorId: 'doc-jenkins',
              serviceId: 'srv-general',
            },
            {
              id: 'arc-tanaka',
              image: '/src/assets/images/doctor_arab_male_cardio_1798110246256.jpg',
              kicker: 'Cardiology · 16 yrs',
              title: 'Dr. Tariq Al-Mansour',
              description:
                'Preventive cardiologist delivering 12-lead ECG screenings and long-term metabolic risk coaching.',
              ctaLabel: 'Book Cardiology Screening',
              objectPosition: 'center top',
              doctorId: 'doc-tanaka',
              serviceId: 'srv-cardio',
            },
            {
              id: 'arc-roberts',
              image: '/src/assets/images/doctor_arab_female_pediatric_1798110246249.jpg',
              kicker: 'Pediatrics · 12 yrs',
              title: 'Dr. Nadia Karim',
              description:
                'Unhurried newborn, childhood, and adolescent wellness visits in a reassuring family-centered suite.',
              ctaLabel: 'Book Pediatric Visit',
              objectPosition: 'center top',
              doctorId: 'doc-roberts',
              serviceId: 'srv-pediatrics',
            },
            {
              id: 'arc-turner',
              image: '/src/assets/images/doctor_arab_male_dental_1798110247366.jpg',
              kicker: 'Dental Aesthetics · 14 yrs',
              title: 'Dr. Rami Khoury',
              description:
                'Conservative restorative dentistry and enamel-safe whitening with natural shade calibration.',
              ctaLabel: 'Book Dental Consultation',
              objectPosition: 'center top',
              doctorId: 'doc-turner',
              serviceId: 'srv-whitening',
            },
            {
              id: 'arc-suite',
              image: '/src/assets/images/clinic_arab_consultation_1798110247753.jpg',
              kicker: 'Private Care · 06',
              title: 'Acoustic Consultation Suite',
              description:
                'Sound-insulated private suites designed for confidential diagnostics and calm family consultations.',
              ctaLabel: 'Reserve a Consultation',
              objectPosition: 'center center',
            },
          ],
    [language],
  );

  const handleBookService = (service: ClinicService) => {
    onOpenBooking({
      serviceId: service.id,
      doctorId: service.availableDoctorIds[0],
    });
  };

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setContactError('');
    if (!contactName.trim() || contactMobile.replace(/\D/g, '').length < 7 || !contactMessage.trim()) {
      setContactError(
        language === 'ar'
          ? 'يُرجى إدخال الاسم ورقم الجوال والرسالة.'
          : 'Please enter your name, mobile number, and message.',
      );
      setContactState('error');
      return;
    }
    setContactState('sending');
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: contactName.trim(),
          mobile: contactMobile.trim(),
          message: contactMessage.trim(),
        }),
      });
      if (!res.ok) {
        const body = await res.json();
        setContactError(
          body.error || (language === 'ar' ? 'تعذّر إرسال الرسالة.' : 'Could not send message.'),
        );
        setContactState('error');
        return;
      }
      setContactState('sent');
      setContactName('');
      setContactMobile('');
      setContactMessage('');
    } catch {
      setContactError('Network error. Please try again.');
      setContactState('error');
    }
  };

  return (
    <div className="min-h-screen bg-[#FAFAF8] text-[#1C2423]">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-40 border-b border-[#E4E2DA] bg-[#FAFAF8]/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-6 py-4">
          <a
            href="#top"
            className="inline-flex items-center whitespace-nowrap shrink-0"
          >
            <TrustCareLogo wordmark={t.brand} size="md" />
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#5A6562]">
            <a
              href="#services"
              className="hover:text-[#1C2423] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              {t.navServices}
            </a>
            <a
              href="#team"
              className="hover:text-[#1C2423] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              {t.navTeam}
            </a>
            <a
              href="#pricing"
              className="hover:text-[#1C2423] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              {t.navPricing}
            </a>
            <a
              href="#about"
              className="hover:text-[#1C2423] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              {t.navAbout}
            </a>
            <a
              href="#contact"
              className="hover:text-[#1C2423] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              {t.navContact}
            </a>
          </nav>

          <button
            type="button"
            onClick={() => onOpenBooking()}
            className="rounded-lg bg-[#134E4A] px-4 py-2 text-xs sm:text-sm font-medium text-white hover:bg-[#0F3D3A] transition-colors whitespace-nowrap shrink-0"
          >
            {t.bookAppointment}
          </button>
        </div>
      </header>

      <main id="top" className="overflow-x-clip">
        {/* Hero Split */}
        <section id="hero" className="snap-section mx-auto max-w-7xl px-6 pt-12 pb-10 lg:pt-16 lg:pb-12">
          <div className="grid gap-10 lg:grid-cols-12 items-stretch">
            <WebflowTranslate direction="up" distance={28} duration={760} className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-xs font-medium text-[#134E4A] mb-4">{t.heroEyebrow}</p>
              <h1 className="font-serif text-[clamp(2.35rem,4.4vw,3.75rem)] leading-[1.08] tracking-tight text-[#1C2423] max-w-xl">
                {t.heroHeadline}
              </h1>
              <p className="mt-5 text-base leading-7 text-[#5A6562] max-w-lg">{t.heroSubtitle}</p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => onOpenBooking()}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#134E4A] px-6 py-3 text-sm font-medium text-white hover:bg-[#0F3D3A] transition-colors whitespace-nowrap shrink-0"
                >
                  {t.heroCta}
                  <ArrowRight className={`h-4 w-4 ${isRtl ? 'rotate-180' : ''}`} />
                </button>
                {nextSlot && (
                  <button
                    type="button"
                    onClick={() =>
                      onOpenBooking({
                        doctorId: nextSlot.doctorId,
                        date: nextSlot.date,
                        time: nextSlot.time,
                      })
                    }
                    className="inline-flex items-center gap-2 rounded-lg border border-[#E4E2DA] bg-white px-4 py-3 text-sm font-medium text-[#1C2423] hover:border-[#134E4A] transition-colors whitespace-nowrap shrink-0"
                  >
                    <Calendar className="h-4 w-4 text-[#134E4A]" />
                    {t.nextSlotLabel}: {nextSlot.formattedDate}, {nextSlot.time}
                  </button>
                )}
              </div>

              {/* Clean unboxed workspace switcher links */}
              <div className="mt-8 pt-6 border-t border-[#E4E2DA] flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#5A6562]">
                <span className="font-medium text-[#1C2423]">{t.connectedPlatforms}</span>
                <button
                  type="button"
                  onClick={onOpenAdmin}
                  className="text-[#134E4A] hover:underline underline-offset-4 font-medium"
                >
                  {t.adminDashboard}
                </button>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={onOpenMobile}
                  className="text-[#134E4A] hover:underline underline-offset-4 font-medium"
                >
                  {t.mobileApp}
                </button>
                <span aria-hidden="true">·</span>
                <a href="#portfolio" className="text-[#134E4A] hover:underline underline-offset-4 font-medium">
                  {t.portfolioSlider}
                </a>
                <span aria-hidden="true">·</span>
                <a href="#arc-slider" className="text-[#134E4A] hover:underline underline-offset-4 font-medium">
                  {t.cinematicArc}
                </a>
                <span aria-hidden="true">·</span>
                <a href="#contact" className="hover:text-[#1C2423] transition-colors">
                  {t.clinicMapHours}
                </a>
              </div>
            </WebflowTranslate>

            <WebflowTranslate direction="right" distance={34} delay={110} duration={840} scale={0.97} className="lg:col-span-6">
              <div className="relative h-full min-h-[340px] lg:min-h-[460px] w-full overflow-hidden rounded-2xl border border-[#E4E2DA] bg-[#F2F1EC]">
                <WebflowScrollTranslate y={18} className="h-full w-full">
                  <img
                    src="/src/assets/images/hero_clinic_arab_reception_1798110246542.jpg"
                    alt="TrustCare sunlit reception pavilion"
                    referrerPolicy="no-referrer"
                    className="h-full w-full scale-[1.06] object-cover object-center"
                  />
                </WebflowScrollTranslate>
              </div>
            </WebflowTranslate>
          </div>

          {/* Full-width 4-column statistics bar */}
          <WebflowTranslate direction="up" distance={24} delay={180} duration={700}>
          <div className="mt-10 grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-[#E4E2DA] rounded-xl border border-[#E4E2DA] bg-white">
            <div className="px-6 py-5">
              <p className="font-serif text-3xl text-[#1C2423] tabular-nums">
                {data.stats.yearsExperience} {t.statYears}
              </p>
              <p className="text-xs text-[#5A6562] mt-1">{t.statYearsSub}</p>
            </div>
            <div className="px-6 py-5">
              <p className="font-serif text-3xl text-[#1C2423] tabular-nums">
                {data.stats.patientsServed.toLocaleString()}+
              </p>
              <p className="text-xs text-[#5A6562] mt-1">{t.statPatients}</p>
            </div>
            <div className="px-6 py-5">
              <p className="font-serif text-3xl text-[#1C2423] tabular-nums">
                {data.stats.averageRating.toFixed(1)} / 5.0
              </p>
              <p className="text-xs text-[#5A6562] mt-1">
                {data.stats.totalReviews.toLocaleString()} {t.statRating}
              </p>
            </div>
            <div className="px-6 py-5">
              <p
                className="font-serif text-3xl text-[#1C2423] tabular-nums"
                dir={language === 'ar' ? 'rtl' : 'ltr'}
              >
                {language === 'ar'
                  ? data.stats.sameDayAvailability.replace(/same-day/i, 'في نفس اليوم')
                  : data.stats.sameDayAvailability}
              </p>
              <p className="text-xs text-[#5A6562] mt-1">{t.statSameDay}</p>
            </div>
          </div>
          </WebflowTranslate>
        </section>

        {/* Services Section (8 services) */}
        <section id="services" className="snap-section border-t border-[#E4E2DA] bg-white py-20">
          <div className="mx-auto max-w-7xl px-6">
            <WebflowTranslate direction="up" distance={24}>
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
              <div className="max-w-2xl">
                <h2 className="font-serif text-3xl sm:text-4xl text-[#1C2423]">{t.servicesTitle}</h2>
                <p className="mt-3 text-sm sm:text-base text-[#5A6562] leading-7">
                  {t.servicesSubtitle}
                </p>
              </div>
              <a
                href="#pricing"
                className="text-sm font-medium text-[#134E4A] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
              >
                {t.viewFullPricing}
              </a>
            </div>
            </WebflowTranslate>

            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {data.services.map((service, index) => {
                const IconComp = SERVICE_ICONS[service.icon] || Stethoscope;
                const arSrv = language === 'ar' ? AR_SERVICES[service.id] : undefined;
                return (
                  <WebflowTranslate
                    key={service.id}
                    direction="up"
                    distance={28}
                    delay={Math.min(index * 55, 360)}
                    className="h-full"
                  >
                  <article
                    className="group flex h-full flex-col justify-between rounded-xl border border-[#E4E2DA] bg-[#FAFAF8] p-6 transition-colors hover:border-[#134E4A]/50 hover:bg-white"
                  >
                    <div>
                      <div className="flex items-center justify-between mb-5">
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#E6EFED] text-[#134E4A]">
                          <IconComp className="h-5 w-5" />
                        </div>
                        <span className="font-mono text-xs text-[#5A6562] tabular-nums">
                          {String(index + 1).padStart(2, '0')}
                        </span>
                      </div>
                      <p className="text-xs text-[#5A6562] mb-1">
                        {arSrv?.category || service.category} · {service.durationMinutes}{' '}
                        {language === 'ar' ? 'دقيقة' : 'min'}
                      </p>
                      <h3 className="font-serif text-xl text-[#1C2423] leading-snug">
                        {arSrv?.name || service.name}
                      </h3>
                      <p className="mt-2.5 text-sm leading-6 text-[#5A6562]">
                        {arSrv?.description || service.description}
                      </p>
                    </div>
                    <div className="mt-6 pt-4 border-t border-[#E4E2DA] flex items-center justify-between">
                      <span className="font-mono text-sm font-medium text-[#1C2423] tabular-nums">
                        ${service.price}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleBookService(service)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#134E4A] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
                      >
                        {t.bookService}
                        <ArrowRight className={`h-3.5 w-3.5 ${isRtl ? 'rotate-180' : ''}`} />
                      </button>
                    </div>
                  </article>
                  </WebflowTranslate>
                );
              })}
            </div>
          </div>
        </section>

        {/* Parallax Scroll Pro Showcase */}
        <ParallaxScrollPro onBookClick={() => onOpenBooking()} />

        {/* Medical Team with Specialty Filter */}
        <section id="team" className="snap-section border-t border-[#E4E2DA] bg-[#FAFAF8] py-20">
          <div className="mx-auto max-w-7xl px-6">
            <WebflowTranslate direction="up" distance={24}>
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
              <div className="max-w-xl">
                <h2 className="font-serif text-3xl sm:text-4xl text-[#1C2423]">{t.teamTitle}</h2>
                <p className="mt-3 text-sm sm:text-base text-[#5A6562] leading-7">
                  {t.teamSubtitle}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-1 rounded-lg bg-[#F2F1EC] p-1">
                {specialties.map((spec) => (
                  <button
                    key={spec}
                    type="button"
                    onClick={() => setSpecialtyFilter(spec)}
                    className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      specialtyFilter === spec
                        ? 'bg-white text-[#1C2423] shadow-xs'
                        : 'text-[#5A6562] hover:text-[#1C2423]'
                    }`}
                  >
                    {spec === 'All' ? t.allSpecialties : SPECIALTY_LABELS[language]?.[spec] || spec}
                  </button>
                ))}
              </div>
            </div>
            </WebflowTranslate>

            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {filteredDoctors.map((doc, idx) => {
                const arDoc = language === 'ar' ? AR_DOCTORS[doc.id] : undefined;
                return (
                <WebflowTranslate
                  key={doc.id}
                  direction="up"
                  distance={32}
                  delay={idx * 75}
                  scale={0.98}
                  className="h-full"
                >
                <article
                  className="flex h-full flex-col overflow-hidden rounded-xl border border-[#E4E2DA] bg-white"
                >
                  <div className="aspect-[3/4] w-full overflow-hidden bg-[#F2F1EC]">
                    <img
                      src={doc.photo}
                      alt={`${arDoc?.name || doc.name}, ${arDoc?.specialty || doc.specialty}`}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover object-top"
                    />
                  </div>
                  <div className="flex flex-1 flex-col justify-between p-5">
                    <div>
                      <p className="text-xs text-[#134E4A] font-medium">
                        {arDoc?.specialty || doc.specialty}
                      </p>
                      <h3 className="font-serif text-xl text-[#1C2423] mt-0.5">
                        {arDoc?.name || doc.name}
                      </h3>
                      <p className="text-xs text-[#5A6562] mt-1">
                        {arDoc?.credentials || doc.credentials}
                      </p>
                      <p className="text-xs text-[#5A6562] mt-2 leading-5">
                        {arDoc?.bio || doc.bio}
                      </p>
                    </div>
                    <div className="mt-5 pt-4 border-t border-[#E4E2DA] flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1 text-xs text-[#1C2423] tabular-nums">
                        <Star className="h-3.5 w-3.5 fill-[#134E4A] text-[#134E4A]" />
                        {doc.rating.toFixed(1)} · {doc.experienceYears}{' '}
                        {language === 'ar' ? 'عاماً' : 'yrs'}
                      </span>
                      <button
                        type="button"
                        onClick={() => onOpenBooking({ doctorId: doc.id })}
                        className="text-xs font-semibold text-[#134E4A] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
                      >
                        {t.bookVisit}
                      </button>
                    </div>
                  </div>
                </article>
                </WebflowTranslate>
                );
              })}
            </div>
          </div>
        </section>

        {/* Interactive CarouselLite (3D Ring & Classic) */}
        <section id="gallery" className="snap-section border-t border-[#E4E2DA] bg-[#F2F1EC] py-20">
          <div className="mx-auto max-w-7xl px-6">
            <CarouselLite
              slides={carouselSlides}
              defaultLayout="ring"
              autoplayMs={4500}
              onSelectSlide={(slide) => {
                if (slide.id.startsWith('gal-doc-')) {
                  onOpenBooking({ doctorId: slide.id.replace('gal-', '') });
                } else {
                  onOpenBooking();
                }
              }}
            />
          </div>
        </section>

        {/* Operating Hours, Holidays & Next Available Slot */}
        <section id="hours" className="snap-section border-t border-[#E4E2DA] bg-white py-16">
          <div className="mx-auto max-w-7xl px-6">
            <div className="grid gap-8 lg:grid-cols-12 items-start">
              <WebflowTranslate direction="left" distance={34} className="lg:col-span-5">
              <div className="rounded-xl border border-[#E4E2DA] bg-[#134E4A] p-8 text-white">
                <p className="text-xs text-white/80 font-medium">{t.realTimeScheduling}</p>
                <h2 className="font-serif text-3xl mt-2 leading-tight">
                  {t.nextAvailableHeading}
                </h2>
                {nextSlot ? (
                  <div className="mt-6 space-y-1.5">
                    <p className="font-mono text-2xl tabular-nums">
                      {nextSlot.formattedDate} · {nextSlot.time}
                    </p>
                    <p className="text-sm text-white/85">
                      {language === 'ar'
                        ? `${AR_DOCTORS[nextSlot.doctorId]?.name || nextSlot.doctorName} · ${
                            AR_DOCTORS[nextSlot.doctorId]?.specialty ||
                            SPECIALTY_LABELS.ar[nextSlot.specialty] ||
                            nextSlot.specialty
                          }`
                        : `${nextSlot.doctorName} · ${nextSlot.specialty}`}
                    </p>
                  </div>
                ) : (
                  <p className="mt-4 text-sm text-white/85">
                    {language === 'ar'
                      ? 'جارٍ التحقق من المواعيد المتاحة...'
                      : language === 'fr'
                        ? 'Vérification des disponibilités...'
                        : 'Checking live calendar...'}
                  </p>
                )}
                <button
                  type="button"
                  onClick={() =>
                    onOpenBooking(
                      nextSlot
                        ? {
                            doctorId: nextSlot.doctorId,
                            date: nextSlot.date,
                            time: nextSlot.time,
                          }
                        : undefined,
                    )
                  }
                  className="mt-8 inline-flex items-center gap-2 rounded-lg bg-white px-5 py-2.5 text-sm font-medium text-[#134E4A] hover:bg-[#F2F1EC] transition-colors"
                >
                  {t.reserveSlot}
                  <ArrowRight className={`h-4 w-4 ${isRtl ? 'rotate-180' : ''}`} />
                </button>
              </div>
              </WebflowTranslate>

              <WebflowTranslate direction="right" distance={34} delay={90} className="lg:col-span-7 grid gap-6 sm:grid-cols-2">
                <div className="rounded-xl border border-[#E4E2DA] bg-[#FAFAF8] p-6">
                  <div className="flex items-center gap-2 mb-4">
                    <Clock className="h-4 w-4 text-[#134E4A]" />
                    <h3 className="font-serif text-xl text-[#1C2423]">{t.operatingHours}</h3>
                  </div>
                  <dl className="divide-y divide-[#E4E2DA] text-sm">
                    {data.operatingHours.map((h) => {
                      const arHour = language === 'ar' ? AR_HOURS[h.day] : undefined;
                      return (
                        <div key={h.day} className="py-3 flex flex-col gap-0.5">
                          <dt className="font-medium text-[#1C2423]">{arHour?.day || h.day}</dt>
                          <dd className="text-[#5A6562] tabular-nums">{arHour?.hours || h.hours}</dd>
                        </div>
                      );
                    })}
                  </dl>
                </div>

                <div className="rounded-xl border border-[#E4E2DA] bg-[#FAFAF8] p-6">
                  <div className="flex items-center gap-2 mb-4">
                    <Calendar className="h-4 w-4 text-[#134E4A]" />
                    <h3 className="font-serif text-xl text-[#1C2423]">{t.upcomingHolidays}</h3>
                  </div>
                  <dl className="divide-y divide-[#E4E2DA] text-sm">
                    {data.holidays.map((hol) => {
                      const arHol = language === 'ar' ? AR_HOLIDAYS[hol.date] : undefined;
                      return (
                        <div key={hol.date} className="py-2.5 flex items-start justify-between gap-3">
                          <div>
                            <dt className="font-medium text-[#1C2423]">{arHol?.name || hol.name}</dt>
                            <dd className="text-xs text-[#5A6562]">{arHol?.note || hol.note}</dd>
                          </div>
                          <span className="font-mono text-xs text-[#5A6562] tabular-nums shrink-0" dir="ltr">
                            {hol.date}
                          </span>
                        </div>
                      );
                    })}
                  </dl>
                </div>
              </WebflowTranslate>
            </div>
          </div>
        </section>

        {/* Editorial Portfolio Slider */}
        <PortfolioSlider
          items={portfolioItems}
          onBookProgram={(item) =>
            onOpenBooking({ doctorId: item.doctorId, serviceId: item.serviceId })
          }
        />

        {/* Service Menu & Pricing */}
        <section id="pricing" className="snap-section border-t border-[#E4E2DA] bg-[#FAFAF8] py-20">
          <div className="mx-auto max-w-7xl px-6">
            <WebflowTranslate direction="up" distance={24}>
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
              <div>
                <h2 className="font-serif text-3xl sm:text-4xl text-[#1C2423]">{t.pricingTitle}</h2>
                <p className="mt-2 text-sm text-[#5A6562]">{t.pricingSubtitle}</p>
              </div>
              <p className="text-xs font-medium text-[#1C2423] bg-[#F2F1EC] px-3.5 py-2 rounded-lg border border-[#E4E2DA]">
                {t.pricingDisclaimer}
              </p>
            </div>
            </WebflowTranslate>

            <WebflowTranslate direction="up" distance={28} delay={80}>
            <div className="overflow-x-auto rounded-xl border border-[#E4E2DA] bg-white">
              <table className="w-full text-start border-collapse text-sm">
                <thead>
                  <tr className="border-b border-[#E4E2DA] bg-[#FAFAF8] text-xs font-medium text-[#5A6562]">
                    <th className="py-3.5 px-5 text-start">{t.thService}</th>
                    <th className="py-3.5 px-5 text-start">{t.thDepartment}</th>
                    <th className="py-3.5 px-5 text-start">{t.thDuration}</th>
                    <th className="py-3.5 px-5 text-start">{t.thNotes}</th>
                    <th className="py-3.5 px-5 text-end">{t.thFee}</th>
                    <th className="py-3.5 px-5 text-end">{t.thAction}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4E2DA]">
                  {data.services.map((srv) => {
                    const arSrv = language === 'ar' ? AR_SERVICES[srv.id] : undefined;
                    return (
                    <tr key={srv.id} className="hover:bg-[#FAFAF8] transition-colors">
                      <td className="py-4 px-5 font-medium text-[#1C2423]">
                        {arSrv?.name || srv.name}
                      </td>
                      <td className="py-4 px-5 text-[#5A6562]">{arSrv?.category || srv.category}</td>
                      <td className="py-4 px-5 font-mono text-xs text-[#5A6562] tabular-nums">
                        {srv.durationMinutes} {language === 'ar' ? 'دقيقة' : 'min'}
                      </td>
                      <td className="py-4 px-5 text-xs text-[#5A6562]">
                        {arSrv?.priceNote || srv.priceNote}
                      </td>
                      <td className="py-4 px-5 text-end font-mono font-medium text-[#1C2423] tabular-nums" dir="ltr">
                        ${srv.price}
                      </td>
                      <td className="py-4 px-5 text-end">
                        <button
                          type="button"
                          onClick={() => handleBookService(srv)}
                          className="text-xs font-semibold text-[#134E4A] hover:underline underline-offset-4 whitespace-nowrap"
                        >
                          {t.bookService}
                        </button>
                      </td>
                    </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            </WebflowTranslate>
          </div>
        </section>

        {/* Testimonials Loop Carousel */}
        <TestimonialsLoopCarousel
          reviews={localizedReviews}
          averageRating={data.stats.averageRating}
          totalReviews={data.stats.totalReviews}
        />

        {/* About Us & Insurance Partners */}
        <section id="about" className="snap-section border-t border-[#E4E2DA] bg-[#FAFAF8] py-20">
          <div className="mx-auto max-w-7xl px-6">
            <div className="grid gap-12 lg:grid-cols-12 items-center">
              <WebflowTranslate direction="left" distance={36} scale={0.97} className="lg:col-span-6">
                <div className="overflow-hidden rounded-2xl border border-[#E4E2DA] bg-[#F2F1EC] aspect-[4/3]">
                  <WebflowScrollTranslate y={-16} className="h-full w-full">
                    <img
                      src="/src/assets/images/clinic_arab_consultation_1798110247753.jpg"
                      alt="Private consultation suite at TrustCare"
                      referrerPolicy="no-referrer"
                      className="h-full w-full scale-[1.06] object-cover"
                    />
                  </WebflowScrollTranslate>
                </div>
              </WebflowTranslate>
              <WebflowTranslate direction="right" distance={34} delay={100} className="lg:col-span-6 space-y-5">
                <h2 className="font-serif text-3xl sm:text-4xl text-[#1C2423]">{t.aboutTitle}</h2>
                <p className="text-sm sm:text-base leading-7 text-[#5A6562]">{t.aboutStory}</p>
                <p className="text-sm sm:text-base leading-7 text-[#5A6562]">
                  <strong className="font-semibold text-[#1C2423]">{t.aboutVisionLabel}</strong>{' '}
                  {t.aboutVision}
                </p>

                <div className="pt-4 border-t border-[#E4E2DA]">
                  <p className="text-xs font-medium text-[#1C2423] mb-3">{t.insuranceTitle}</p>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {data.insurancePartners.map((ins) => (
                      <div
                        key={ins.name}
                        className="rounded-lg border border-[#E4E2DA] bg-white px-3.5 py-2.5"
                      >
                        <p className="text-xs font-semibold text-[#1C2423]" dir="ltr">
                          {ins.name}
                        </p>
                        <p className="text-[11px] text-[#5A6562] mt-0.5">
                          {language === 'ar' ? AR_INSURANCE_PLAN[ins.name] || ins.planType : ins.planType}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </WebflowTranslate>
            </div>
          </div>
        </section>

        {/* Cinematic Arc Slider */}
        <CinematicArcSlider
          slides={arcSlides}
          onSelectAction={(slide) =>
            onOpenBooking(
              slide.doctorId
                ? { doctorId: slide.doctorId, serviceId: slide.serviceId }
                : undefined,
            )
          }
        />

        {/* Social Media Feeds Hub: Instagram, Facebook, Custom Twitter, YouTube & TikTok */}
        <SocialFeedsHub
          onBookRelated={(opts) => onOpenBooking(opts)}
        />

        {/* FAQ Accordion (12 questions) */}
        <section id="faq" className="snap-section border-t border-[#E4E2DA] bg-white py-20">
          <div className="mx-auto max-w-4xl px-6">
            <WebflowTranslate direction="up" distance={24}>
            <div className="text-center mb-12">
              <h2 className="font-serif text-3xl sm:text-4xl text-[#1C2423]">{t.faqTitle}</h2>
              <p className="mt-2 text-sm text-[#5A6562]">{t.faqSubtitle}</p>
            </div>
            </WebflowTranslate>
            <WebflowTranslate direction="up" distance={26} delay={70}>
            <div className="divide-y divide-[#E4E2DA] rounded-xl border border-[#E4E2DA] bg-[#FAFAF8]">
              {data.faqs.map((faq) => {
                const isOpen = openFaqId === faq.id;
                const arFaq = language === 'ar' ? AR_FAQS[faq.id] : undefined;
                return (
                  <div key={faq.id}>
                    <button
                      type="button"
                      onClick={() => setOpenFaqId(isOpen ? '' : faq.id)}
                      aria-expanded={isOpen}
                      className="flex w-full items-center justify-between gap-4 px-6 py-4 text-start hover:bg-white transition-colors"
                    >
                      <div>
                        <p className="text-[11px] text-[#134E4A] font-medium mb-0.5">
                          {arFaq?.category || faq.category}
                        </p>
                        <span className="text-sm sm:text-base font-medium text-[#1C2423]">
                          {arFaq?.question || faq.question}
                        </span>
                      </div>
                      <ChevronDown
                        className={`h-4 w-4 text-[#5A6562] shrink-0 transition-transform ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <div className="px-6 pb-5 text-sm leading-6 text-[#5A6562] bg-white/70">
                        {arFaq?.answer || faq.answer}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
            </WebflowTranslate>
          </div>
        </section>

        {/* Contact Section + Google Maps */}
        <section id="contact" className="snap-section border-t border-[#E4E2DA] bg-[#FAFAF8] py-20">
          <div className="mx-auto max-w-7xl px-6">
            <WebflowTranslate direction="up" distance={24}>
            <div className="max-w-xl mb-12">
              <h2 className="font-serif text-3xl sm:text-4xl text-[#1C2423]">{t.contactTitle}</h2>
              <p className="mt-2 text-sm text-[#5A6562]">
                {t.contactSubtitle}{' '}
                <span dir="ltr" className="inline-block">
                  {data.address}
                </span>
                .
              </p>
            </div>
            </WebflowTranslate>

            <div className="grid gap-10 lg:grid-cols-12 items-start">
              <WebflowTranslate direction="left" distance={34} className="lg:col-span-5 space-y-6">
                <form
                  onSubmit={handleContactSubmit}
                  className="rounded-xl border border-[#E4E2DA] bg-white p-6 space-y-4"
                >
                  <h3 className="font-serif text-xl text-[#1C2423]">{t.sendMessageTitle}</h3>
                  {contactState === 'sent' && (
                    <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-900">
                      <Check className="h-4 w-4 shrink-0" />
                      {t.sentNotice}
                    </div>
                  )}
                  {contactState === 'error' && contactError && (
                    <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800">
                      {contactError}
                    </div>
                  )}
                  <label className="block space-y-1">
                    <span className="text-xs font-medium text-[#1C2423]">{t.fieldName}</span>
                    <input
                      required
                      type="text"
                      value={contactName}
                      onChange={(e) => setContactName(e.target.value)}
                      placeholder={t.fieldName}
                      className="w-full rounded-lg border border-[#E4E2DA] bg-transparent px-3.5 py-2.5 text-sm text-[#1C2423] focus:border-[#134E4A] focus:outline-none"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-xs font-medium text-[#1C2423]">{t.fieldMobile}</span>
                    <input
                      required
                      type="tel"
                      dir="ltr"
                      value={contactMobile}
                      onChange={(e) => setContactMobile(e.target.value)}
                      placeholder="+1 (415) 555-0100"
                      className="w-full rounded-lg border border-[#E4E2DA] bg-transparent px-3.5 py-2.5 text-sm text-[#1C2423] text-start focus:border-[#134E4A] focus:outline-none"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-xs font-medium text-[#1C2423]">{t.fieldMessage}</span>
                    <textarea
                      required
                      rows={4}
                      value={contactMessage}
                      onChange={(e) => setContactMessage(e.target.value)}
                      placeholder={t.fieldMessage}
                      className="w-full rounded-lg border border-[#E4E2DA] bg-transparent px-3.5 py-2.5 text-sm text-[#1C2423] focus:border-[#134E4A] focus:outline-none"
                    />
                  </label>
                  <button
                    type="submit"
                    disabled={contactState === 'sending'}
                    className="w-full rounded-lg bg-[#134E4A] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#0F3D3A] disabled:opacity-60 transition-colors"
                  >
                    {contactState === 'sending' ? t.sendingBtn : t.sendBtn}
                  </button>
                </form>

                <div className="grid sm:grid-cols-2 gap-3 text-sm">
                  <a
                    href={`tel:${data.phone.replace(/[^\d+]/g, '')}`}
                    className="flex items-center gap-3 rounded-xl border border-[#E4E2DA] bg-white px-4 py-3.5 hover:border-[#134E4A] transition-colors"
                  >
                    <Phone className="h-4 w-4 text-[#134E4A] shrink-0" />
                    <div>
                      <p className="text-[11px] text-[#5A6562]">{t.phoneLabel}</p>
                      <p className="font-mono text-xs font-medium text-[#1C2423] tabular-nums" dir="ltr">
                        {data.phone}
                      </p>
                    </div>
                  </a>
                  <a
                    href={`https://wa.me/${data.whatsapp}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-3 rounded-xl border border-[#E4E2DA] bg-white px-4 py-3.5 hover:border-[#134E4A] transition-colors"
                  >
                    <MessageCircle className="h-4 w-4 text-[#134E4A] shrink-0" />
                    <div>
                      <p className="text-[11px] text-[#5A6562]">{t.whatsappLabel}</p>
                      <p className="text-xs font-medium text-[#1C2423]">{t.whatsappAction}</p>
                    </div>
                  </a>
                </div>
              </WebflowTranslate>

              <WebflowTranslate direction="right" distance={34} delay={90} className="lg:col-span-7 space-y-4">
                <ClinicMap
                  clinicName={data.clinicName}
                  address={data.address}
                  coordinates={data.coordinates}
                  phone={data.phone}
                />
                <div className="grid sm:grid-cols-3 gap-4 rounded-xl border border-[#E4E2DA] bg-white p-5 text-xs">
                  {data.operatingHours.map((h) => {
                    const arHour = language === 'ar' ? AR_HOURS[h.day] : undefined;
                    return (
                      <div key={h.day}>
                        <p className="font-semibold text-[#1C2423]">{arHour?.day || h.day}</p>
                        <p className="text-[#5A6562] mt-1 tabular-nums">{arHour?.hours || h.hours}</p>
                      </div>
                    );
                  })}
                </div>
              </WebflowTranslate>
            </div>
          </div>
        </section>
      </main>

      <FullPageSnapNav sections={snapSections} />

      {/* Quiet Editorial Footer */}
      <footer className="border-t border-[#E4E2DA] bg-white py-12">
        <div className="mx-auto max-w-7xl px-6">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div>
              <TrustCareLogo wordmark={t.brand} size="md" />
              <p className="text-xs text-[#5A6562] mt-2">{data.address}</p>
            </div>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[#5A6562]">
              <button
                type="button"
                onClick={onOpenAdmin}
                className="font-medium text-[#1C2423] hover:text-[#134E4A]"
              >
                {t.adminDashboard}
              </button>
              <button
                type="button"
                onClick={onOpenMobile}
                className="font-medium text-[#1C2423] hover:text-[#134E4A]"
              >
                {t.mobileApp}
              </button>
              <button
                type="button"
                onClick={() => onOpenPolicies('privacy')}
                className="hover:text-[#1C2423]"
              >
                {t.privacyPolicy}
              </button>
              <button
                type="button"
                onClick={() => onOpenPolicies('terms')}
                className="hover:text-[#1C2423]"
              >
                {t.termsOfUse}
              </button>
              <button
                type="button"
                onClick={() => onOpenPolicies('refund')}
                className="hover:text-[#1C2423]"
              >
                {t.refundPolicy}
              </button>
            </div>
          </div>
          <p className="mt-8 pt-6 border-t border-[#E4E2DA] text-xs text-[#5A6562]">
            © {new Date().getFullYear()} {t.brand}. {t.pricingDisclaimer}
          </p>
        </div>
      </footer>
    </div>
  );
}
