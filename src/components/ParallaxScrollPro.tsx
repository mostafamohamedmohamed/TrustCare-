import { useEffect, useRef, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { usePreferences } from '../contexts/PreferencesContext';

interface ParallaxScrollProProps {
  onBookClick: () => void;
}

export default function ParallaxScrollPro({ onBookClick }: ParallaxScrollProProps) {
  const { isRtl } = usePreferences();
  const sectionRef = useRef<HTMLElement | null>(null);
  const [progress, setProgress] = useState(0.5);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReducedMotion(mq.matches);
    sync();
    mq.addEventListener?.('change', sync);
    return () => mq.removeEventListener?.('change', sync);
  }, []);

  useEffect(() => {
    if (reducedMotion) return;
    let rafId = 0;

    const update = () => {
      const el = sectionRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 800;
      const total = rect.height + vh;
      const raw = (vh - rect.top) / Math.max(total, 1);
      setProgress(Math.min(1, Math.max(0, raw)));
    };

    const onScroll = () => {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(update);
    };

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [reducedMotion]);

  // Centered offset from -1 to +1
  const delta = reducedMotion ? 0 : (progress - 0.5) * 2;
  const bgTranslateY = delta * -48;
  const bgScale = reducedMotion ? 1 : 1.06 + Math.abs(delta) * 0.04;
  const fgCardY = delta * 36;
  const accentFloatY = delta * -28;
  const textOpacity = reducedMotion ? 1 : Math.min(1, Math.max(0.72, 1 - Math.abs(delta) * 0.35));

  return (
    <section
      id="parallax"
      ref={sectionRef}
      aria-label={isRtl ? 'استعراض الملاذ المعماري للعيادة' : 'Architectural Sanctuary Showcase'}
      className="snap-section relative overflow-hidden border-t border-[#E4E2DA] bg-[#1C2423] text-white"
    >
      {/* Depth Layer 1: Parallax Background Photography */}
      <div
        className="absolute inset-0 will-change-transform pointer-events-none"
        style={{
          transform: `translate3d(0, ${bgTranslateY}px, 0) scale(${bgScale})`,
        }}
      >
        <img
          src="/src/assets/images/hero_clinic_arab_reception_1798110246542.jpg"
          alt={
            isRtl
              ? 'العمارة الهادئة لعيادة تراست كير'
              : 'TrustCare pavilion architecture'
          }
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover object-center opacity-35"
        />
      </div>
      <div
        className={`absolute inset-0 pointer-events-none ${
          isRtl
            ? 'bg-gradient-to-l from-[#132220]/90 via-[#132220]/75 to-[#132220]/65'
            : 'bg-gradient-to-r from-[#132220]/90 via-[#132220]/75 to-[#132220]/65'
        }`}
      />

      {/* Foreground Layered Content */}
      <div className="relative mx-auto max-w-7xl px-6 py-24 lg:py-32">
        <div className="grid gap-12 lg:grid-cols-12 items-center">
          {/* Layer 2: Primary Copy */}
          <div
            className="lg:col-span-6 space-y-6 will-change-transform"
            style={{
              opacity: textOpacity,
              transform: `translate3d(0, ${delta * -14}px, 0)`,
            }}
          >
            <p className="text-xs font-medium text-[#A7D5D0]">
              {isRtl ? 'مصمّمة للتعافي والهدوء' : 'Designed for Calm Recovery'}
            </p>
            <h2 className="font-serif text-3xl sm:text-5xl leading-[1.18] tracking-tight text-white">
              {isRtl
                ? 'تصميم معماري هادئ يقترن بعمق الرعاية الطبية المتأنّية.'
                : 'Quiet architecture paired with unhurried clinical depth.'}
            </h2>
            <p className="text-sm sm:text-base leading-7 text-white/80 max-w-xl">
              {isRtl
                ? 'يحلّ الضوء الطبيعي والأجنحة الحجرية العازلة للصوت والتشخيص داخل العيادة محلّ صالات الانتظار الصاخبة، لتسير كل زيارة بالوتيرة التي تستحقّها صحتك.'
                : 'Natural daylight, acoustic stone suites, and on-site diagnostics replace noisy waiting rooms—allowing every visit to move at the pace your health deserves.'}
            </p>
            <div className="grid grid-cols-3 gap-6 pt-4 border-t border-white/15">
              <div>
                <p className="font-mono text-2xl tabular-nums text-white">
                  {isRtl ? '45 دقيقة' : '45 min'}
                </p>
                <p className="text-xs text-white/70 mt-1">
                  {isRtl ? 'متوسط استشارة المريض الجديد' : 'Average new-patient consult'}
                </p>
              </div>
              <div>
                <p className="font-mono text-2xl tabular-nums text-white">
                  {isRtl ? '24 ساعة' : '24 hrs'}
                </p>
                <p className="text-xs text-white/70 mt-1">
                  {isRtl ? 'صدور نتائج التحاليل الروتينية' : 'Routine lab turnaround'}
                </p>
              </div>
              <div>
                <p className="font-mono text-2xl tabular-nums text-white">
                  {isRtl ? '4 أجنحة' : '4 suites'}
                </p>
                <p className="text-xs text-white/70 mt-1">
                  {isRtl ? 'تخصصات طبية متكاملة' : 'Coordinated specialties'}
                </p>
              </div>
            </div>
            <div className="pt-2">
              <button
                type="button"
                onClick={onBookClick}
                className="inline-flex items-center gap-2 rounded-lg bg-white px-6 py-3 text-sm font-medium text-[#134E4A] hover:bg-[#F2F1EC] transition-colors"
              >
                {isRtl ? 'احجز زيارة في العيادة' : 'Schedule a Clinic Visit'}
                <ArrowRight className={`h-4 w-4 ${isRtl ? 'rotate-180' : ''}`} />
              </button>
            </div>
          </div>

          {/* Layer 3: Counter-scrolling Consultation Suite Plate + Floating Detail */}
          <div className="lg:col-span-6 relative">
            <div
              className="overflow-hidden rounded-2xl border border-white/20 shadow-2xl will-change-transform bg-[#132220]"
              style={{
                transform: `translate3d(0, ${fgCardY}px, 0)`,
              }}
            >
              <img
                src="/src/assets/images/clinic_arab_consultation_1798110247753.jpg"
                alt={
                  isRtl
                    ? 'غرفة استشارة خاصة مضاءة بالضوء الطبيعي'
                    : 'Private daylight consultation room'
                }
                referrerPolicy="no-referrer"
                className="aspect-[4/3] w-full object-cover"
              />
            </div>

            <div
              className={`mt-4 sm:mt-0 sm:absolute sm:-bottom-8 ${
                isRtl ? 'sm:-right-8' : 'sm:-left-8'
              } max-w-[260px] rounded-xl border border-white/15 bg-[#0F3D3A]/95 backdrop-blur-md p-5 shadow-xl will-change-transform`}
              style={{
                transform: `translate3d(0, ${accentFloatY}px, 0)`,
              }}
            >
              <p className="font-mono text-[11px] text-[#A7D5D0] tabular-nums">
                {isRtl
                  ? `عمق التمرير · ${Math.round(progress * 100)}%`
                  : `Scroll Depth · ${Math.round(progress * 100)}%`}
              </p>
              <p className="font-serif text-lg text-white mt-1 leading-snug">
                {isRtl ? 'أجنحة خاصة عازلة للصوت' : 'Acoustic Private Suites'}
              </p>
              <p className="text-xs text-white/75 mt-1 leading-5">
                {isRtl
                  ? 'غرف معزولة صوتياً مصمّمة لخصوصية الرعاية وراحة العائلة.'
                  : 'Sound-insulated rooms engineered for confidential care and family comfort.'}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
