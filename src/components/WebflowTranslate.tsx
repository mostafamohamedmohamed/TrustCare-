import { useEffect, useRef, useState } from 'react';
import { usePreferences } from '../contexts/PreferencesContext';

export type TranslateDirection = 'up' | 'down' | 'left' | 'right' | 'none';

interface WebflowTranslateProps {
  children: React.ReactNode;
  direction?: TranslateDirection;
  distance?: number;
  delay?: number;
  duration?: number;
  scale?: number;
  once?: boolean;
  className?: string;
}

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReduced(mq.matches);
    sync();
    mq.addEventListener?.('change', sync);
    return () => mq.removeEventListener?.('change', sync);
  }, []);
  return reduced;
}

/**
 * Webflow IX2-style GPU-composited Translate reveal animation.
 * Smoothly translates elements into place with Webflow's signature cubic-bezier(0.16, 1, 0.3, 1)
 * curve on scroll-into-view. Automatically mirrors left/right axes in RTL mode.
 */
export function WebflowTranslate({
  children,
  direction = 'up',
  distance = 30,
  delay = 0,
  duration = 720,
  scale = 1,
  once = true,
  className = '',
}: WebflowTranslateProps) {
  const { isRtl } = usePreferences();
  const ref = useRef<HTMLDivElement | null>(null);
  const reducedMotion = usePrefersReducedMotion();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (reducedMotion) {
      setVisible(true);
      return;
    }
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setVisible(true);
          if (once) observer.unobserve(el);
        } else if (!once) {
          setVisible(false);
        }
      },
      { threshold: 0.12, rootMargin: '0px 0px -36px 0px' },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [once, reducedMotion]);

  const rtlFactor = isRtl ? -1 : 1;
  let tx = 0;
  let ty = 0;

  if (!visible && !reducedMotion) {
    switch (direction) {
      case 'up':
        ty = distance;
        break;
      case 'down':
        ty = -distance;
        break;
      case 'left':
        tx = -distance * rtlFactor;
        break;
      case 'right':
        tx = distance * rtlFactor;
        break;
      case 'none':
        break;
    }
  }

  const transform =
    visible || reducedMotion
      ? 'translate3d(0, 0, 0) scale(1)'
      : `translate3d(${tx}px, ${ty}px, 0) scale(${scale})`;

  return (
    <div
      ref={ref}
      className={className}
      style={{
        opacity: visible || reducedMotion ? 1 : 0,
        transform,
        transition: reducedMotion
          ? 'none'
          : `transform ${duration}ms cubic-bezier(0.16, 1, 0.3, 1) ${delay}ms, opacity ${Math.round(
              duration * 0.78,
            )}ms cubic-bezier(0.16, 1, 0.3, 1) ${delay}ms`,
        willChange: visible || reducedMotion ? 'auto' : 'transform, opacity',
      }}
    >
      {children}
    </div>
  );
}

interface WebflowScrollTranslateProps {
  children: React.ReactNode;
  x?: number;
  y?: number;
  className?: string;
}

/**
 * Continuous scroll-linked Webflow Translate drift wrapper.
 * Moves its content smoothly by up to (x, y) pixels relative to viewport scroll progress.
 */
export function WebflowScrollTranslate({
  children,
  x = 0,
  y = 24,
  className = '',
}: WebflowScrollTranslateProps) {
  const { isRtl } = usePreferences();
  const ref = useRef<HTMLDivElement | null>(null);
  const reducedMotion = usePrefersReducedMotion();
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (reducedMotion) return;
    let rafId = 0;

    const update = () => {
      const el = ref.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 900;
      // Normalized -1 (below) to +1 (above), centered at 0
      const raw = (vh * 0.5 - (rect.top + rect.height * 0.5)) / (vh * 0.85);
      setProgress(Math.max(-1, Math.min(1, raw)));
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

  const tx = reducedMotion ? 0 : progress * x * (isRtl ? -1 : 1);
  const ty = reducedMotion ? 0 : progress * y;

  return (
    <div ref={ref} className={className}>
      <div
        style={{
          transform: `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0)`,
          willChange: reducedMotion ? 'auto' : 'transform',
        }}
      >
        {children}
      </div>
    </div>
  );
}
