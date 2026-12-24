import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Pause, Play } from 'lucide-react';
import { usePreferences } from '../contexts/PreferencesContext';

export interface PortfolioSlideItem {
  id: string;
  department: string;
  title: string;
  summary: string;
  metricLabel: string;
  metricValue: string;
  duration: string;
  fee: number;
  image: string;
  objectPosition?: string;
  doctorId: string;
  serviceId: string;
}

interface PortfolioSliderProps {
  items: PortfolioSlideItem[];
  onBookProgram: (item: PortfolioSlideItem) => void;
}

export default function PortfolioSlider({ items, onBookProgram }: PortfolioSliderProps) {
  const { isRtl } = usePreferences();
  const [filter, setFilter] = useState('All');
  const [index, setIndex] = useState(0);
  const [dragDelta, setDragDelta] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [autoplay, setAutoplay] = useState(true);
  const [hovered, setHovered] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const startXRef = useRef<number | null>(null);

  const departments = useMemo(
    () => ['All', ...Array.from(new Set(items.map((it) => it.department)))],
    [items],
  );

  const filteredItems = useMemo(
    () => (filter === 'All' ? items : items.filter((it) => it.department === filter)),
    [items, filter],
  );

  useEffect(() => {
    setIndex(0);
  }, [filter]);

  useEffect(() => {
    setFilter('All');
  }, [isRtl]);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReducedMotion(mq.matches);
    sync();
    mq.addEventListener?.('change', sync);
    return () => mq.removeEventListener?.('change', sync);
  }, []);

  const count = filteredItems.length;

  useEffect(() => {
    if (!autoplay || hovered || dragging || reducedMotion || count <= 1) return;
    const timer = window.setTimeout(() => {
      setIndex((cur) => (cur + 1) % count);
    }, 5200);
    return () => window.clearTimeout(timer);
  }, [autoplay, hovered, dragging, reducedMotion, count, index]);

  if (!count) return null;

  const safeIndex = Math.min(index, count - 1);
  const active = filteredItems[safeIndex];
  const nextItem = filteredItems[(safeIndex + 1) % count];
  const progressPct = ((safeIndex + 1) / count) * 100;

  const go = (next: number) => {
    setIndex(((next % count) + count) % count);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    startXRef.current = e.clientX;
    setDragging(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (startXRef.current === null) return;
    setDragDelta(e.clientX - startXRef.current);
  };

  const handlePointerUp = () => {
    if (startXRef.current === null) return;
    const dx = dragDelta;
    startXRef.current = null;
    setDragging(false);
    setDragDelta(0);
    if (dx < -48) go(safeIndex + 1);
    else if (dx > 48) go(safeIndex - 1);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLElement>) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      go(safeIndex + 1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      go(safeIndex - 1);
    }
  };

  return (
    <section
      id="portfolio"
      tabIndex={0}
      onKeyDown={handleKeyDown}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      aria-label={isRtl ? 'عرض البرامج الطبية' : 'Clinical Programs Portfolio Slider'}
      className="snap-section border-t border-[#E4E2DA] bg-[#FAFAF8] py-20 focus-visible:outline-2 focus-visible:outline-[#134E4A]"
    >
      <div className="mx-auto max-w-7xl px-6">
        {/* Header & Filter Bar */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
          <div>
            <p className="text-xs font-medium text-[#134E4A]">
              {isRtl ? 'برامج الرعاية المميّزة' : 'Featured Care Programs'}
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl text-[#1C2423] mt-1">
              {isRtl ? 'استعراض البرامج الطبية' : 'Portfolio Slider'}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex flex-wrap gap-1 rounded-lg bg-[#F2F1EC] p-1">
              {departments.map((dept) => (
                <button
                  key={dept}
                  type="button"
                  onClick={() => setFilter(dept)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    filter === dept
                      ? 'bg-white text-[#1C2423] shadow-xs'
                      : 'text-[#5A6562] hover:text-[#1C2423]'
                  }`}
                >
                  {dept === 'All' && isRtl ? 'الكل' : dept}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <span dir="ltr" className="font-mono text-xs text-[#1C2423] tabular-nums mr-1">
                {String(safeIndex + 1).padStart(2, '0')}{' '}
                <span className="text-[#5A6562]">/ {String(count).padStart(2, '0')}</span>
              </span>
              {!reducedMotion && count > 1 && (
                <button
                  type="button"
                  onClick={() => setAutoplay((a) => !a)}
                  aria-label={
                    isRtl
                      ? autoplay
                        ? 'إيقاف العرض التلقائي'
                        : 'تشغيل العرض التلقائي'
                      : autoplay
                        ? 'Pause slider autoplay'
                        : 'Play slider autoplay'
                  }
                  className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#E4E2DA] bg-white text-[#1C2423] hover:border-[#134E4A] transition-colors"
                >
                  {autoplay ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                </button>
              )}
              <button
                type="button"
                onClick={() => go(safeIndex - 1)}
                aria-label={isRtl ? 'البرنامج السابق' : 'Previous program'}
                className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#E4E2DA] bg-white text-[#1C2423] hover:border-[#134E4A] transition-colors"
              >
                <ArrowLeft className={`h-4 w-4 ${isRtl ? 'rotate-180' : ''}`} />
              </button>
              <button
                type="button"
                onClick={() => go(safeIndex + 1)}
                aria-label={isRtl ? 'البرنامج التالي' : 'Next program'}
                className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#E4E2DA] bg-white text-[#1C2423] hover:border-[#134E4A] transition-colors"
              >
                <ArrowRight className={`h-4 w-4 ${isRtl ? 'rotate-180' : ''}`} />
              </button>
            </div>
          </div>
        </div>

        {/* Main Asymmetric Slider with Peek Next Preview */}
        <div
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className="grid gap-4 lg:grid-cols-12 items-stretch select-none cursor-grab active:cursor-grabbing"
        >
          {/* Active Portfolio Card */}
          <div className="lg:col-span-9 grid md:grid-cols-12 rounded-2xl border border-[#E4E2DA] bg-white overflow-hidden">
            <div dir="ltr" className="md:col-span-7 relative h-[300px] sm:h-[420px] overflow-hidden bg-[#F2F1EC]">
              <div
                className="flex h-full"
                style={{
                  width: `${count * 100}%`,
                  transform: `translate3d(calc(-${(safeIndex * 100) / count}% + ${dragDelta}px), 0, 0)`,
                  transition:
                    dragging || reducedMotion
                      ? 'none'
                      : 'transform 620ms cubic-bezier(0.16, 1, 0.3, 1)',
                }}
              >
                {filteredItems.map((item) => (
                  <div
                    key={item.id}
                    className="relative h-full shrink-0"
                    style={{ width: `${100 / count}%` }}
                  >
                    <img
                      src={item.image}
                      alt={item.title}
                      draggable={false}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                      style={{ objectPosition: item.objectPosition || 'center top' }}
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="md:col-span-5 flex flex-col justify-between p-7 sm:p-8">
              <div className="space-y-3.5">
                <p className="text-xs font-medium text-[#134E4A]">
                  {active.department} · {active.duration}
                </p>
                <h3 className="font-serif text-2xl sm:text-3xl text-[#1C2423] leading-tight">
                  {active.title}
                </h3>
                <p className="text-sm leading-6 text-[#5A6562]">{active.summary}</p>
              </div>

              <div className="mt-8 space-y-5">
                <div className="grid grid-cols-2 gap-4 pt-5 border-t border-[#E4E2DA]">
                  <div>
                    <p className="text-[11px] text-[#5A6562]">{active.metricLabel}</p>
                    <p className="font-serif text-2xl text-[#1C2423] tabular-nums mt-0.5">
                      {active.metricValue}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-[#5A6562]">{isRtl ? 'السعر' : 'Standard Fee'}</p>
                    <p dir="ltr" className="font-mono text-2xl text-[#134E4A] tabular-nums mt-0.5 text-start">
                      ${active.fee}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onBookProgram(active)}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#134E4A] px-5 py-3 text-sm font-medium text-white hover:bg-[#0F3D3A] transition-colors"
                >
                  {isRtl ? `احجز زيارة ${active.department}` : `Book ${active.department} Visit`}
                  <ArrowRight className={`h-4 w-4 ${isRtl ? 'rotate-180' : ''}`} />
                </button>
              </div>
            </div>
          </div>

          {/* Peek Next Slide Card (Desktop) */}
          {count > 1 && (
            <button
              type="button"
              onClick={() => go(safeIndex + 1)}
              className="group hidden lg:flex lg:col-span-3 relative flex-col justify-end overflow-hidden rounded-2xl border border-[#E4E2DA] bg-[#1C2423] text-start min-h-[420px]"
            >
              <img
                src={nextItem.image}
                alt={isRtl ? `التالي: ${nextItem.title}` : `Up next: ${nextItem.title}`}
                draggable={false}
                referrerPolicy="no-referrer"
                className="absolute inset-0 h-full w-full object-cover opacity-75 transition-transform duration-500 group-hover:scale-105"
                style={{ objectPosition: nextItem.objectPosition || 'center top' }}
              />
              <div className="relative bg-gradient-to-t from-black/85 via-black/45 to-transparent p-6 pt-20 text-white w-full">
                <p className="font-mono text-[11px] text-white/75 tabular-nums">
                  {isRtl
                    ? `التالي · ${String(((safeIndex + 1) % count) + 1).padStart(2, '0')}`
                    : `Up Next · ${String(((safeIndex + 1) % count) + 1).padStart(2, '0')}`}
                </p>
                <p className="font-serif text-xl mt-1 leading-snug">{nextItem.department}</p>
                <p className="text-xs text-white/80 mt-1 line-clamp-2">{nextItem.title}</p>
              </div>
            </button>
          )}
        </div>

        {/* Linear Progress Track */}
        <div className="mt-6 h-[2px] w-full bg-[#E4E2DA] overflow-hidden rounded-full">
          <div
            className="h-full bg-[#134E4A]"
            style={{
              width: `${progressPct}%`,
              transition: reducedMotion ? 'none' : 'width 420ms cubic-bezier(0.16, 1, 0.3, 1)',
            }}
          />
        </div>

        {/* Thumbnail Quick-Jump Row */}
        <div className="mt-5 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {filteredItems.map((item, idx) => {
            const isActive = idx === safeIndex;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => go(idx)}
                className={`group flex items-center gap-3 rounded-xl border p-2 text-start transition-colors ${
                  isActive
                    ? 'border-[#134E4A] bg-white'
                    : 'border-[#E4E2DA] bg-white/60 hover:bg-white hover:border-[#134E4A]/40'
                }`}
              >
                <img
                  src={item.image}
                  alt=""
                  referrerPolicy="no-referrer"
                  className="h-11 w-11 rounded-lg object-cover object-top shrink-0 bg-[#F2F1EC]"
                />
                <div className="min-w-0">
                  <p className="font-mono text-[10px] text-[#5A6562] tabular-nums">
                    {String(idx + 1).padStart(2, '0')}
                  </p>
                  <p className="text-xs font-medium text-[#1C2423] truncate">{item.department}</p>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
