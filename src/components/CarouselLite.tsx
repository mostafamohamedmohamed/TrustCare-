import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import { usePreferences } from '../contexts/PreferencesContext';

export interface CarouselLiteSlide {
  id: string;
  image: string;
  title: string;
  subtitle: string;
  kicker?: string;
  objectPosition?: string;
}

interface CarouselLiteProps {
  slides: CarouselLiteSlide[];
  defaultLayout?: 'ring' | 'classic';
  autoplayMs?: number;
  onSelectSlide?: (slide: CarouselLiteSlide) => void;
}

function wrapIndex(i: number, len: number): number {
  if (len <= 0) return 0;
  return ((i % len) + len) % len;
}

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReduced(mq.matches);
    update();
    mq.addEventListener?.('change', update);
    return () => mq.removeEventListener?.('change', update);
  }, []);
  return reduced;
}

export default function CarouselLite({
  slides,
  defaultLayout = 'ring',
  autoplayMs = 4500,
  onSelectSlide,
}: CarouselLiteProps) {
  const { isRtl } = usePreferences();
  const [layout, setLayout] = useState<'ring' | 'classic'>(defaultLayout);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isHovered, setIsHovered] = useState(false);
  const [isInView, setIsInView] = useState(false);
  const [dragDeltaX, setDragDeltaX] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [stageWidth, setStageWidth] = useState(900);

  const reducedMotion = usePrefersReducedMotion();
  const rootRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const dragStartRef = useRef<{ x: number; moved: boolean } | null>(null);

  const count = slides.length;

  // Measure stage width responsively with ResizeObserver
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const update = () => setStageWidth(el.clientWidth || 900);
    update();
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', update);
      return () => window.removeEventListener('resize', update);
    }
    const ro = new ResizeObserver((entries) => {
      const w = entries[0]?.contentRect?.width;
      if (w) setStageWidth(w);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Pause autoplay when scrolled off-screen
  useEffect(() => {
    const el = rootRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setIsInView(true);
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => setIsInView(Boolean(entry?.isIntersecting)),
      { threshold: 0.25 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const goTo = useCallback(
    (idx: number) => {
      setActiveIndex(wrapIndex(idx, count));
    },
    [count],
  );

  const next = useCallback(() => goTo(activeIndex + 1), [activeIndex, goTo]);
  const prev = useCallback(() => goTo(activeIndex - 1), [activeIndex, goTo]);

  // Autoplay resets full timer on every index change
  useEffect(() => {
    if (!isPlaying || isHovered || !isInView || reducedMotion || isDragging || count <= 1) return;
    const timer = window.setTimeout(() => {
      setActiveIndex((cur) => wrapIndex(cur + 1, count));
    }, autoplayMs);
    return () => window.clearTimeout(timer);
  }, [activeIndex, isPlaying, isHovered, isInView, reducedMotion, isDragging, count, autoplayMs]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    dragStartRef.current = { x: e.clientX, moved: false };
    setIsDragging(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStartRef.current) return;
    const dx = e.clientX - dragStartRef.current.x;
    if (Math.abs(dx) > 5) dragStartRef.current.moved = true;
    setDragDeltaX(dx);
  };

  const handlePointerUp = () => {
    if (!dragStartRef.current) return;
    const dx = dragDeltaX;
    dragStartRef.current = null;
    setIsDragging(false);
    setDragDeltaX(0);
    if (dx < -48) next();
    else if (dx > 48) prev();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      next();
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      prev();
    }
  };

  // Responsive card geometry matching CarouselLite scaling behavior
  const ringMetrics = useMemo(() => {
    const isNarrow = stageWidth < 640;
    const cardW = isNarrow ? Math.min(260, stageWidth * 0.72) : Math.min(340, stageWidth * 0.36);
    const cardH = isNarrow ? 300 : 360;
    const radius = isNarrow ? Math.max(150, stageWidth * 0.42) : Math.min(380, stageWidth * 0.34);
    const stepDeg = 360 / Math.max(count, 1);
    const dragDeg = (dragDeltaX / Math.max(stageWidth, 300)) * stepDeg * 1.4;
    return { cardW, cardH, radius, stepDeg, dragDeg };
  }, [stageWidth, count, dragDeltaX]);

  const activeSlide = slides[activeIndex];
  if (!count) return null;

  return (
    <div
      ref={rootRef}
      tabIndex={0}
      onKeyDown={handleKeyDown}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      aria-label={isRtl ? 'معرض صور العيادة' : 'Clinic Gallery Carousel'}
      className="rounded-2xl border border-[#E4E2DA] bg-white p-6 sm:p-8 focus-visible:outline-2 focus-visible:outline-[#134E4A]"
    >
      {/* Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
        <div>
          <p className="text-xs font-medium text-[#134E4A]">
            {isRtl ? 'معرض تفاعلي' : 'Interactive Gallery'}
          </p>
          <h3 className="font-serif text-2xl sm:text-3xl text-[#1C2423] mt-0.5">
            {isRtl ? 'المساحات والفريق الطبي' : 'Spaces & Care Team'}
          </h3>
        </div>

        <div className="flex items-center gap-3">
          <div
            className="flex rounded-lg bg-[#F2F1EC] p-1"
            role="tablist"
            aria-label={isRtl ? 'نمط عرض المعرض' : 'Carousel layout'}
          >
            {(
              [
                ['ring', isRtl ? 'حلقة ثلاثية الأبعاد' : '3D Ring'],
                ['classic', isRtl ? 'كلاسيكي' : 'Classic'],
              ] as const
            ).map(([mode, label]) => (
              <button
                key={mode}
                type="button"
                role="tab"
                aria-selected={layout === mode}
                onClick={() => setLayout(mode)}
                className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  layout === mode
                    ? 'bg-white text-[#1C2423] shadow-xs'
                    : 'text-[#5A6562] hover:text-[#1C2423]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {!reducedMotion && (
            <button
              type="button"
              onClick={() => setIsPlaying((p) => !p)}
              aria-label={
                isRtl
                  ? isPlaying
                    ? 'إيقاف التشغيل التلقائي'
                    : 'تشغيل العرض التلقائي'
                  : isPlaying
                    ? 'Pause autoplay'
                    : 'Play autoplay'
              }
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#E4E2DA] text-[#1C2423] hover:border-[#134E4A] transition-colors"
            >
              {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            </button>
          )}
        </div>
      </div>

      {/* Stage */}
      <div
        ref={stageRef}
        dir="ltr"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className="relative w-full select-none overflow-hidden cursor-grab active:cursor-grabbing"
        style={{ height: layout === 'ring' ? ringMetrics.cardH + 56 : 400 }}
      >
        {layout === 'ring' ? (
          <div
            className="flex h-full w-full items-center justify-center"
            style={{ perspective: '1250px' }}
          >
            <div
              className="relative"
              style={{
                width: ringMetrics.cardW,
                height: ringMetrics.cardH,
                transformStyle: 'preserve-3d',
                transform: `translateZ(-${ringMetrics.radius}px) rotateY(${
                  -activeIndex * ringMetrics.stepDeg + ringMetrics.dragDeg
                }deg)`,
                transition:
                  isDragging || reducedMotion
                    ? 'none'
                    : 'transform 700ms cubic-bezier(0.16, 1, 0.3, 1)',
              }}
            >
              {slides.map((slide, idx) => {
                const angle = idx * ringMetrics.stepDeg;
                // Compute shortest angular distance for depth dimming
                let diff = Math.abs(wrapIndex(idx - activeIndex, count));
                diff = Math.min(diff, count - diff);
                const isActive = idx === activeIndex;
                const opacity = isActive ? 1 : diff === 1 ? 0.78 : 0.45;
                return (
                  <button
                    key={slide.id}
                    type="button"
                    onClick={() => {
                      if (isActive) onSelectSlide?.(slide);
                      else goTo(idx);
                    }}
                    className="group absolute inset-0 overflow-hidden rounded-2xl border border-[#E4E2DA] bg-[#F2F1EC] text-left shadow-lg focus-visible:outline-2 focus-visible:outline-[#134E4A]"
                    style={{
                      transform: `rotateY(${angle}deg) translateZ(${ringMetrics.radius}px)`,
                      opacity,
                      backfaceVisibility: 'hidden',
                      transition: reducedMotion ? 'none' : 'opacity 500ms ease',
                    }}
                  >
                    <img
                      src={slide.image}
                      alt={slide.title}
                      draggable={false}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                      style={{ objectPosition: slide.objectPosition || 'center top' }}
                    />
                    <div
                      dir={isRtl ? 'rtl' : 'ltr'}
                      className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent p-5 pt-16 text-white text-start"
                    >
                      {slide.kicker && (
                        <p className="text-[11px] text-white/80 font-medium">{slide.kicker}</p>
                      )}
                      <p className="font-serif text-lg leading-snug mt-0.5">{slide.title}</p>
                      <p className="text-xs text-white/80 mt-0.5 line-clamp-1">{slide.subtitle}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="relative h-full w-full overflow-hidden rounded-xl border border-[#E4E2DA] bg-[#F2F1EC]">
            <div
              className="flex h-full"
              style={{
                width: `${count * 100}%`,
                transform: `translate3d(calc(-${(activeIndex * 100) / count}% + ${dragDeltaX}px), 0, 0)`,
                transition:
                  isDragging || reducedMotion
                    ? 'none'
                    : 'transform 560ms cubic-bezier(0.16, 1, 0.3, 1)',
              }}
            >
              {slides.map((slide) => (
                <div
                  key={slide.id}
                  onClick={() => onSelectSlide?.(slide)}
                  className="relative h-full shrink-0"
                  style={{ width: `${100 / count}%` }}
                >
                  <img
                    src={slide.image}
                    alt={slide.title}
                    draggable={false}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                    style={{ objectPosition: slide.objectPosition || 'center 25%' }}
                  />
                  <div
                    dir={isRtl ? 'rtl' : 'ltr'}
                    className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent p-6 sm:p-8 text-white text-start"
                  >
                    {slide.kicker && (
                      <p className="text-xs text-white/80 font-medium">{slide.kicker}</p>
                    )}
                    <p className="font-serif text-2xl sm:text-3xl mt-1">{slide.title}</p>
                    <p className="text-sm text-white/85 mt-1 max-w-xl">{slide.subtitle}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Footer Nav: Arrows, Active Caption, Dots */}
      <div className="mt-6 pt-5 border-t border-[#E4E2DA] flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <p dir="ltr" className="font-mono text-[11px] text-[#5A6562] tabular-nums text-start">
            {String(activeIndex + 1).padStart(2, '0')} / {String(count).padStart(2, '0')}
          </p>
          <p className="text-sm font-medium text-[#1C2423] truncate">{activeSlide.title}</p>
        </div>

        <div className="flex items-center gap-2">
          {slides.map((s, idx) => (
            <button
              key={s.id}
              type="button"
              onClick={() => goTo(idx)}
              aria-label={
                isRtl ? `الانتقال إلى الشريحة ${idx + 1}: ${s.title}` : `Go to slide ${idx + 1}: ${s.title}`
              }
              className={`h-2 rounded-full transition-all ${
                idx === activeIndex ? 'w-6 bg-[#134E4A]' : 'w-2 bg-[#E4E2DA] hover:bg-[#5A6562]'
              }`}
            />
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={prev}
            aria-label={isRtl ? 'الشريحة السابقة' : 'Previous slide'}
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#E4E2DA] bg-white text-[#1C2423] hover:border-[#134E4A] transition-colors"
          >
            <ChevronLeft className={`h-4 w-4 ${isRtl ? 'rotate-180' : ''}`} />
          </button>
          <button
            type="button"
            onClick={next}
            aria-label={isRtl ? 'الشريحة التالية' : 'Next slide'}
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#E4E2DA] bg-white text-[#1C2423] hover:border-[#134E4A] transition-colors"
          >
            <ChevronRight className={`h-4 w-4 ${isRtl ? 'rotate-180' : ''}`} />
          </button>
        </div>
      </div>
    </div>
  );
}
