import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import { usePreferences } from '../contexts/PreferencesContext';

export interface ArcSlideItem {
  id: string;
  image: string;
  kicker: string;
  title: string;
  description: string;
  ctaLabel?: string;
  objectPosition?: string;
  doctorId?: string;
  serviceId?: string;
}

interface CinematicArcSliderProps {
  slides: ArcSlideItem[];
  onSelectAction?: (slide: ArcSlideItem) => void;
}

function signedOffset(idx: number, active: number, count: number): number {
  let diff = idx - active;
  if (diff > count / 2) diff -= count;
  if (diff < -count / 2) diff += count;
  return diff;
}

export default function CinematicArcSlider({ slides, onSelectAction }: CinematicArcSliderProps) {
  const { isRtl } = usePreferences();
  const [activeIndex, setActiveIndex] = useState(0);
  const [autoplay, setAutoplay] = useState(true);
  const [hovered, setHovered] = useState(false);
  const [dragOffset, setDragOffset] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [stageWidth, setStageWidth] = useState(1100);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const startXRef = useRef<number | null>(null);
  const count = slides.length;

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReducedMotion(mq.matches);
    sync();
    mq.addEventListener?.('change', sync);
    return () => mq.removeEventListener?.('change', sync);
  }, []);

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const update = () => setStageWidth(el.clientWidth || 1100);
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

  const go = useCallback(
    (next: number) => {
      if (!count) return;
      setActiveIndex(((next % count) + count) % count);
    },
    [count],
  );

  useEffect(() => {
    if (!autoplay || hovered || dragging || reducedMotion || count <= 1) return;
    const timer = window.setTimeout(() => go(activeIndex + 1), 4800);
    return () => window.clearTimeout(timer);
  }, [autoplay, hovered, dragging, reducedMotion, count, activeIndex, go]);

  if (!count) return null;

  const active = slides[activeIndex];
  const isCompact = stageWidth < 680;
  const cardWidth = isCompact ? Math.min(250, stageWidth * 0.68) : Math.min(340, stageWidth * 0.31);
  const cardHeight = isCompact ? 320 : 410;
  const xStep = isCompact ? cardWidth * 0.72 : cardWidth * 0.88;
  const dragStep = dragOffset / Math.max(cardWidth, 240);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    startXRef.current = e.clientX;
    setDragging(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (startXRef.current === null) return;
    setDragOffset(e.clientX - startXRef.current);
  };

  const handlePointerUp = () => {
    if (startXRef.current === null) return;
    const dx = dragOffset;
    startXRef.current = null;
    setDragging(false);
    setDragOffset(0);
    if (dx < -45) go(activeIndex + 1);
    else if (dx > 45) go(activeIndex - 1);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLElement>) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      go(activeIndex + 1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      go(activeIndex - 1);
    }
  };

  return (
    <section
      id="arc-slider"
      tabIndex={0}
      onKeyDown={handleKeyDown}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      aria-label={isRtl ? 'العرض السينمائي المقوّس' : 'Cinematic Arc Slider'}
      className="snap-section relative overflow-hidden border-t border-[#E4E2DA] bg-[#141D1B] text-white py-20 lg:py-24 focus-visible:outline-2 focus-visible:outline-[#A7D5D0]"
    >
      {/* Subtle ambient backdrop matching active slide */}
      <div className="pointer-events-none absolute inset-0 opacity-20">
        <img
          src={active.image}
          alt=""
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover blur-2xl scale-110 transition-opacity duration-700"
        />
      </div>
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#141D1B]/95 via-[#141D1B]/75 to-[#141D1B]/95" />

      <div className="relative mx-auto max-w-7xl px-6">
        {/* Header */}
        <div className="flex flex-wrap items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-xs font-medium text-[#A7D5D0]">
              {isRtl ? 'مختارات مميّزة' : 'Curated Highlights'}
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl text-white mt-1">
              {isRtl ? 'جولة في أجنحة العيادة والفريق' : 'Cinematic Arc Slider'}
            </h2>
          </div>

          <div className="flex items-center gap-2.5">
            <span dir="ltr" className="font-mono text-xs text-white/80 tabular-nums mr-1">
              {String(activeIndex + 1).padStart(2, '0')}{' '}
              <span className="text-white/45">/ {String(count).padStart(2, '0')}</span>
            </span>
            {!reducedMotion && (
              <button
                type="button"
                onClick={() => setAutoplay((a) => !a)}
                aria-label={
                  isRtl
                    ? autoplay
                      ? 'إيقاف العرض التلقائي'
                      : 'تشغيل العرض التلقائي'
                    : autoplay
                      ? 'Pause arc slider'
                      : 'Play arc slider'
                }
                className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/20 text-white hover:bg-white/10 transition-colors"
              >
                {autoplay ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              </button>
            )}
            <button
              type="button"
              onClick={() => go(activeIndex - 1)}
              aria-label={isRtl ? 'الشريحة السابقة' : 'Previous arc slide'}
              className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/20 text-white hover:bg-white/10 transition-colors"
            >
              <ChevronLeft className={`h-4 w-4 ${isRtl ? 'rotate-180' : ''}`} />
            </button>
            <button
              type="button"
              onClick={() => go(activeIndex + 1)}
              aria-label={isRtl ? 'الشريحة التالية' : 'Next arc slide'}
              className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/20 text-white hover:bg-white/10 transition-colors"
            >
              <ChevronRight className={`h-4 w-4 ${isRtl ? 'rotate-180' : ''}`} />
            </button>
          </div>
        </div>

        {/* Curved Arc Stage */}
        <div
          ref={stageRef}
          dir="ltr"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className="relative w-full select-none cursor-grab active:cursor-grabbing flex items-center justify-center"
          style={{ height: cardHeight + 92 }}
        >
          {slides.map((slide, idx) => {
            const rawOffset = signedOffset(idx, activeIndex, count) + dragStep;
            const absOffset = Math.abs(rawOffset);
            const visible = absOffset <= 2.7;
            // Arc geometry: quadratic vertical drop + gentle radial tilt
            const tx = rawOffset * xStep;
            const ty = Math.pow(absOffset, 1.7) * (isCompact ? 22 : 30);
            const rotateDeg = rawOffset * (isCompact ? 8 : 11);
            const scale = Math.max(0.68, 1 - absOffset * 0.14);
            const opacity = !visible ? 0 : Math.max(0, 1 - absOffset * 0.34);
            const zIndex = Math.round(30 - absOffset * 10);
            const isActive = idx === activeIndex && !dragging;

            return (
              <button
                key={slide.id}
                type="button"
                onClick={() => {
                  if (idx === activeIndex) {
                    onSelectAction?.(slide);
                  } else {
                    go(idx);
                  }
                }}
                aria-label={slide.title}
                className="group absolute overflow-hidden rounded-2xl border border-white/15 bg-[#1C2423] text-left shadow-2xl will-change-transform focus-visible:outline-2 focus-visible:outline-[#A7D5D0]"
                style={{
                  width: cardWidth,
                  height: cardHeight,
                  transform: `translate3d(${tx}px, ${ty}px, 0) rotate(${rotateDeg}deg) scale(${scale})`,
                  opacity,
                  zIndex,
                  pointerEvents: visible ? 'auto' : 'none',
                  transition:
                    dragging || reducedMotion
                      ? 'none'
                      : 'transform 680ms cubic-bezier(0.16, 1, 0.3, 1), opacity 520ms ease',
                }}
              >
                <img
                  src={slide.image}
                  alt={slide.title}
                  draggable={false}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.04]"
                  style={{ objectPosition: slide.objectPosition || 'center top' }}
                />
                <div
                  dir={isRtl ? 'rtl' : 'ltr'}
                  className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent p-6 pt-20 text-white text-start"
                >
                  <p className="text-[11px] font-medium text-[#A7D5D0]">{slide.kicker}</p>
                  <p className="font-serif text-xl sm:text-2xl leading-snug mt-1">
                    {slide.title}
                  </p>
                  {isActive && (
                    <p className="text-xs text-white/80 mt-1.5 line-clamp-2 leading-5">
                      {slide.description}
                    </p>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        {/* Active Caption + Action + Dots */}
        <div className="mt-4 flex flex-col items-center text-center gap-5">
          <div className="flex items-center gap-2">
            {slides.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                aria-label={
                  isRtl
                    ? `عرض الشريحة ${idx + 1}: ${s.title}`
                    : `Select arc slide ${idx + 1}: ${s.title}`
                }
                onClick={() => go(idx)}
                className={`h-1.5 rounded-full transition-all ${
                  idx === activeIndex ? 'w-8 bg-[#A7D5D0]' : 'w-2 bg-white/30 hover:bg-white/60'
                }`}
              />
            ))}
          </div>

          <button
            type="button"
            onClick={() => onSelectAction?.(active)}
            className="inline-flex items-center gap-2 rounded-lg bg-white px-5 py-2.5 text-sm font-medium text-[#134E4A] hover:bg-[#F2F1EC] transition-colors"
          >
            {active.ctaLabel || (isRtl ? `احجز ${active.title}` : `Book ${active.title}`)}
            <ArrowRight className={`h-4 w-4 ${isRtl ? 'rotate-180' : ''}`} />
          </button>
        </div>
      </div>
    </section>
  );
}
