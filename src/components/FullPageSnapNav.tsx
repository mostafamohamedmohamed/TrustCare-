import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronUp, Magnet } from 'lucide-react';
import { usePreferences } from '../contexts/PreferencesContext';

export interface SnapSectionItem {
  id: string;
  label: string;
}

interface FullPageSnapNavProps {
  sections: SnapSectionItem[];
}

const STORAGE_KEY = 'alderwood-snap-enabled';
const HEADER_OFFSET = 72;

export default function FullPageSnapNav({ sections }: FullPageSnapNavProps) {
  const { isRtl, language } = usePreferences();
  const [activeId, setActiveId] = useState<string>(sections[0]?.id || '');
  const [snapEnabled, setSnapEnabled] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === 'false') return false;
      return true;
    } catch {
      return true;
    }
  });
  const [reducedMotion, setReducedMotion] = useState(false);

  const lockUntilRef = useRef(0);
  const wheelAccumRef = useRef(0);
  const wheelResetRef = useRef<number | null>(null);
  const activeIdRef = useRef(activeId);
  activeIdRef.current = activeId;

  const toggleSnap = () => {
    setSnapEnabled((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(STORAGE_KEY, String(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  // Detect prefers-reduced-motion
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReducedMotion(mq.matches);
    sync();
    mq.addEventListener?.('change', sync);
    return () => mq.removeEventListener?.('change', sync);
  }, []);

  // Apply CSS scroll-snap class to document root while mounted & enabled
  useEffect(() => {
    const root = document.documentElement;
    if (snapEnabled) {
      root.classList.add('snap-scroll-active');
    } else {
      root.classList.remove('snap-scroll-active');
    }
    return () => {
      root.classList.remove('snap-scroll-active');
    };
  }, [snapEnabled]);

  const scrollToSection = useCallback(
    (id: string) => {
      const el = document.getElementById(id);
      if (!el) return;
      const top = Math.max(0, el.getBoundingClientRect().top + window.scrollY - HEADER_OFFSET);
      window.scrollTo({
        top,
        behavior: reducedMotion ? 'auto' : 'smooth',
      });
      setActiveId(id);
    },
    [reducedMotion],
  );

  const stepSection = useCallback(
    (delta: 1 | -1) => {
      const idx = sections.findIndex((s) => s.id === activeIdRef.current);
      const safeIdx = idx === -1 ? 0 : idx;
      const nextIdx = Math.max(0, Math.min(sections.length - 1, safeIdx + delta));
      if (nextIdx !== safeIdx) {
        scrollToSection(sections[nextIdx].id);
      }
    },
    [sections, scrollToSection],
  );

  // Track active section with IntersectionObserver + scroll fallback
  useEffect(() => {
    const elements = sections
      .map((s) => document.getElementById(s.id))
      .filter((el): el is HTMLElement => Boolean(el));
    if (!elements.length) return;

    const handleScroll = () => {
      const probeY = window.scrollY + HEADER_OFFSET + window.innerHeight * 0.28;
      let current = elements[0].id;
      for (const el of elements) {
        if (el.offsetTop <= probeY) {
          current = el.id;
        }
      }
      setActiveId(current);
    };

    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleScroll);
    };
  }, [sections]);

  // Smooth FullPage-style wheel snapping (smart edge-aware so tall sections stay scrollable)
  useEffect(() => {
    if (!snapEnabled) return;
    if (typeof window === 'undefined') return;
    // Skip wheel hijack on touch-primary devices where native scroll-snap feels better
    const isCoarsePointer = window.matchMedia?.('(pointer: coarse)').matches;
    if (isCoarsePointer) return;

    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.metaKey || e.shiftKey) return;
      if (Math.abs(e.deltaY) < Math.abs(e.deltaX)) return;
      if (document.querySelector('[role="dialog"]')) return;

      const target = e.target as HTMLElement | null;
      if (
        target &&
        target.closest('input, textarea, select, [data-snap-ignore="true"], .overflow-x-auto')
      ) {
        return;
      }

      const activeEl = document.getElementById(activeIdRef.current);
      if (!activeEl) return;

      const rect = activeEl.getBoundingClientRect();
      const goingDown = e.deltaY > 0;
      const goingUp = e.deltaY < 0;

      // Allow free scrolling inside sections taller than viewport until near an edge
      const nearBottom = rect.bottom <= window.innerHeight + 68;
      const nearTop = rect.top >= HEADER_OFFSET - 68;

      if (goingDown && !nearBottom) return;
      if (goingUp && !nearTop) return;

      const currentIdx = sections.findIndex((s) => s.id === activeIdRef.current);
      if (goingDown && currentIdx >= sections.length - 1) return;
      if (goingUp && currentIdx <= 0) return;

      const now = Date.now();
      if (now < lockUntilRef.current) {
        e.preventDefault();
        return;
      }

      wheelAccumRef.current += e.deltaY;
      if (wheelResetRef.current) window.clearTimeout(wheelResetRef.current);
      wheelResetRef.current = window.setTimeout(() => {
        wheelAccumRef.current = 0;
      }, 140);

      if (Math.abs(wheelAccumRef.current) >= 42) {
        e.preventDefault();
        wheelAccumRef.current = 0;
        lockUntilRef.current = now + 680;
        stepSection(goingDown ? 1 : -1);
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (document.querySelector('[role="dialog"]')) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || tag === 'BUTTON') return;
      if ((e.target as HTMLElement | null)?.closest('[tabindex="0"]')) return;

      if (e.key === 'PageDown') {
        e.preventDefault();
        stepSection(1);
      } else if (e.key === 'PageUp') {
        e.preventDefault();
        stepSection(-1);
      }
    };

    window.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('keydown', onKeyDown);
      if (wheelResetRef.current) window.clearTimeout(wheelResetRef.current);
    };
  }, [snapEnabled, sections, stepSection]);

  const activeIndex = Math.max(
    0,
    sections.findIndex((s) => s.id === activeId),
  );

  const labels = {
    snapOn: language === 'ar' ? 'تمرير متدرّج' : language === 'fr' ? 'Snap actif' : 'Snap On',
    snapOff: language === 'ar' ? 'تمرير حر' : language === 'fr' ? 'Snap off' : 'Snap Off',
    prev: language === 'ar' ? 'القسم السابق' : language === 'fr' ? 'Section précédente' : 'Previous section',
    next: language === 'ar' ? 'القسم التالي' : language === 'fr' ? 'Section suivante' : 'Next section',
  };

  return (
    <aside
      aria-label="FullPage Snap Navigation"
      className={`no-print fixed top-1/2 -translate-y-1/2 z-30 hidden lg:flex flex-col items-center gap-2 rounded-full border border-[#E4E2DA] bg-white/90 px-2 py-3 shadow-sm backdrop-blur-sm ${
        isRtl ? 'left-4' : 'right-4'
      }`}
    >
      <button
        type="button"
        onClick={() => stepSection(-1)}
        disabled={activeIndex === 0}
        aria-label={labels.prev}
        title={labels.prev}
        className="flex h-6 w-6 items-center justify-center rounded-full text-[#5A6562] hover:bg-[#F2F1EC] hover:text-[#1C2423] disabled:opacity-30 transition-colors"
      >
        <ChevronUp className="h-3.5 w-3.5" />
      </button>

      <nav className="flex flex-col items-center gap-2 py-1" aria-label="Page sections">
        {sections.map((section) => {
          const isActive = section.id === activeId;
          return (
            <button
              key={section.id}
              type="button"
              onClick={() => scrollToSection(section.id)}
              aria-label={section.label}
              aria-current={isActive ? 'location' : undefined}
              className="group relative flex h-3.5 w-5 items-center justify-center"
            >
              <span
                className={`block rounded-full transition-all duration-200 ${
                  isActive
                    ? 'h-3 w-1.5 bg-[#134E4A]'
                    : 'h-1.5 w-1.5 bg-[#5A6562]/40 group-hover:bg-[#134E4A]/70 group-hover:scale-125'
                }`}
              />
              <span
                className={`pointer-events-none absolute whitespace-nowrap rounded-md border border-[#E4E2DA] bg-white px-2.5 py-1 text-[11px] font-medium text-[#1C2423] opacity-0 shadow-md transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100 ${
                  isRtl ? 'left-7' : 'right-7'
                }`}
              >
                {section.label}
              </span>
            </button>
          );
        })}
      </nav>

      <button
        type="button"
        onClick={() => stepSection(1)}
        disabled={activeIndex >= sections.length - 1}
        aria-label={labels.next}
        title={labels.next}
        className="flex h-6 w-6 items-center justify-center rounded-full text-[#5A6562] hover:bg-[#F2F1EC] hover:text-[#1C2423] disabled:opacity-30 transition-colors"
      >
        <ChevronDown className="h-3.5 w-3.5" />
      </button>

      <div className="my-0.5 h-px w-4 bg-[#E4E2DA]" />

      <span className="font-mono text-[9px] text-[#5A6562] tabular-nums leading-none">
        {String(activeIndex + 1).padStart(2, '0')}
      </span>

      <button
        type="button"
        onClick={toggleSnap}
        aria-pressed={snapEnabled}
        aria-label={snapEnabled ? labels.snapOn : labels.snapOff}
        title={snapEnabled ? labels.snapOn : labels.snapOff}
        className={`flex h-6 w-6 items-center justify-center rounded-full transition-colors ${
          snapEnabled
            ? 'bg-[#134E4A] text-white hover:bg-[#0F3D3A]'
            : 'bg-[#F2F1EC] text-[#5A6562] hover:text-[#1C2423]'
        }`}
      >
        <Magnet className="h-3 w-3" />
      </button>
    </aside>
  );
}
