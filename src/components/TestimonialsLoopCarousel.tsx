import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Pause, Play, Star } from 'lucide-react';
import type { PatientReview } from '../types/clinic';
import { usePreferences } from '../contexts/PreferencesContext';

interface TestimonialsLoopCarouselProps {
  reviews: PatientReview[];
  averageRating: number;
  totalReviews: number;
}

export default function TestimonialsLoopCarousel({
  reviews,
  averageRating,
  totalReviews,
}: TestimonialsLoopCarouselProps) {
  const { isRtl } = usePreferences();
  const [paused, setPaused] = useState(false);
  const [mode, setMode] = useState<'loop' | 'step'>('loop');
  const [activeIndex, setActiveIndex] = useState(0);

  // Duplicate list so the horizontal CSS loop wraps seamlessly at -50%
  const looped = useMemo(() => [...reviews, ...reviews], [reviews]);
  const count = reviews.length;

  if (!count) return null;

  const go = (next: number) => {
    setActiveIndex(((next % count) + count) % count);
  };

  return (
    <section
      id="reviews"
      aria-label={isRtl ? 'آراء المرضى الموثّقة' : 'Patient Testimonials Loop Carousel'}
      className="snap-section border-t border-[#E4E2DA] bg-[#162321] text-white py-20 overflow-hidden"
    >
      <div className="mx-auto max-w-7xl px-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
          <div className="max-w-xl">
            <p className="text-xs font-medium text-[#A7D5D0]">
              {isRtl
                ? `${averageRating.toFixed(1)} / 5.0 · ${totalReviews.toLocaleString()} تقييماً موثقاً`
                : `${averageRating.toFixed(1)} / 5.0 · ${totalReviews.toLocaleString()} Verified Patient Reviews`}
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl text-white mt-1.5">
              {isRtl ? 'قصص وتجارب المرضى' : 'Patient Stories'}
            </h2>
            <p className="mt-2.5 text-sm text-white/75 leading-6">
              {isRtl
                ? 'آراء مرضانا في أقسام الطب الباطني، وأمراض القلب، وطب الأطفال، وتجميل الأسنان. مرّر المؤشر على أي بطاقة لإيقاف الحركة.'
                : 'Reflections from patients seen across internal medicine, cardiology, pediatrics, and aesthetic dentistry. Hover any card to pause.'}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div
              className="flex rounded-lg bg-white/10 p-1"
              role="tablist"
              aria-label={isRtl ? 'وضع عرض التقييمات' : 'Testimonials mode'}
            >
              {(
                [
                  ['loop', isRtl ? 'تكرار تلقائي' : 'Auto Loop'],
                  ['step', isRtl ? 'عرض متدرّج' : 'Step View'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={mode === id}
                  onClick={() => setMode(id)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    mode === id ? 'bg-white text-[#162321]' : 'text-white/75 hover:text-white'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {mode === 'loop' ? (
              <button
                type="button"
                onClick={() => setPaused((p) => !p)}
                aria-label={
                  isRtl
                    ? paused
                      ? 'استئناف التكرار'
                      : 'إيقاف التكرار'
                    : paused
                      ? 'Resume loop'
                      : 'Pause loop'
                }
                className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/20 text-white hover:bg-white/10 transition-colors"
              >
                {paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => go(activeIndex - 1)}
                  aria-label={isRtl ? 'التقييم السابق' : 'Previous review'}
                  className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/20 text-white hover:bg-white/10 transition-colors"
                >
                  <ChevronLeft className={`h-4 w-4 ${isRtl ? 'rotate-180' : ''}`} />
                </button>
                <button
                  type="button"
                  onClick={() => go(activeIndex + 1)}
                  aria-label={isRtl ? 'التقييم التالي' : 'Next review'}
                  className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/20 text-white hover:bg-white/10 transition-colors"
                >
                  <ChevronRight className={`h-4 w-4 ${isRtl ? 'rotate-180' : ''}`} />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {mode === 'loop' ? (
        <div className="relative w-full" dir="ltr">
          {/* Edge fade gradients */}
          <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-16 sm:w-28 bg-gradient-to-r from-[#162321] to-transparent" />
          <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-16 sm:w-28 bg-gradient-to-l from-[#162321] to-transparent" />

          <div
            className={`flex w-max gap-6 pr-6 animate-testimonials-loop will-change-transform ${
              paused ? 'is-paused' : ''
            }`}
          >
            {looped.map((rev, idx) => (
              <figure
                key={`${rev.id}-${idx}`}
                dir="auto"
                className="flex w-[320px] sm:w-[390px] shrink-0 flex-col justify-between rounded-2xl border border-white/12 bg-white/[0.05] p-7 backdrop-blur-xs transition-colors hover:border-[#A7D5D0]/50 hover:bg-white/[0.08]"
              >
                <div>
                  <div className="flex items-center justify-between gap-3 mb-5">
                    <div
                      className="flex items-center gap-0.5 text-[#A7D5D0]"
                      aria-label={
                        isRtl ? `${rev.rating} من 5 نجوم` : `${rev.rating} out of 5 stars`
                      }
                    >
                      {Array.from({ length: rev.rating }).map((_, i) => (
                        <Star key={i} className="h-3.5 w-3.5 fill-[#A7D5D0]" />
                      ))}
                    </div>
                    <span className="text-[11px] text-white/60">{rev.service}</span>
                  </div>
                  <blockquote className="text-sm sm:text-[15px] leading-7 text-white/95">
                    &ldquo;{rev.quote}&rdquo;
                  </blockquote>
                </div>
                <figcaption className="mt-7 pt-4 border-t border-white/10">
                  <p className="text-sm font-semibold text-white">{rev.patientName}</p>
                  <p className="text-xs text-white/65 mt-0.5">
                    {rev.doctorName} · {rev.date}
                  </p>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      ) : (
        <div className="mx-auto max-w-4xl px-6">
          <div className="rounded-2xl border border-white/15 bg-white/[0.05] p-8 sm:p-12 text-center space-y-6">
            <div
              className="flex items-center justify-center gap-1 text-[#A7D5D0]"
              aria-label={
                isRtl
                  ? `${reviews[activeIndex].rating} من 5 نجوم`
                  : `${reviews[activeIndex].rating} out of 5 stars`
              }
            >
              {Array.from({ length: reviews[activeIndex].rating }).map((_, i) => (
                <Star key={i} className="h-4 w-4 fill-[#A7D5D0]" />
              ))}
            </div>
            <blockquote className="font-serif text-xl sm:text-3xl leading-snug text-white max-w-2xl mx-auto">
              &ldquo;{reviews[activeIndex].quote}&rdquo;
            </blockquote>
            <div>
              <p className="text-sm font-semibold text-white">
                {reviews[activeIndex].patientName}
              </p>
              <p className="text-xs text-white/70 mt-0.5">
                {reviews[activeIndex].service} · {reviews[activeIndex].doctorName} ·{' '}
                {reviews[activeIndex].date}
              </p>
            </div>
            <div className="flex items-center justify-center gap-2 pt-2">
              {reviews.map((r, i) => (
                <button
                  key={r.id}
                  type="button"
                  aria-label={isRtl ? `عرض التقييم ${i + 1}` : `View review ${i + 1}`}
                  onClick={() => go(i)}
                  className={`h-2 rounded-full transition-all ${
                    i === activeIndex ? 'w-7 bg-[#A7D5D0]' : 'w-2 bg-white/25 hover:bg-white/50'
                  }`}
                />
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
