import { useEffect, useLayoutEffect, useState } from 'react';

// Motion helpers. Every effect here is skipped when the visitor has asked for reduced motion,
// and the CSS for them lives under @media (prefers-reduced-motion: no-preference) in styles.css.

export const prefersReducedMotion = () =>
  typeof window === 'undefined' || !window.matchMedia || window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Fades elements matching `selector` up into place the first time they scroll into view.
// Elements added later (data loading, tab switches) are picked up too.
// Without IntersectionObserver or with reduced motion, nothing is hidden, so content always shows.
export function useReveal(selector: string) {
  useLayoutEffect(() => {
    if (prefersReducedMotion() || !('IntersectionObserver' in window)) return;
    const root = document.documentElement;
    root.classList.add('motion-ready');

    const io = new IntersectionObserver((entries) => {
      let i = 0;
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        const el = e.target as HTMLElement;
        // Things that come into view together arrive one after another, a little apart.
        el.style.setProperty('--reveal-delay', `${Math.min(i++, 6) * 70}ms`);
        el.classList.add('in');
        io.unobserve(el);
      }
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });

    const scan = () => {
      document.querySelectorAll<HTMLElement>(selector).forEach((el) => {
        if (el.hasAttribute('data-reveal')) return;
        el.setAttribute('data-reveal', '');
        io.observe(el);
      });
    };
    scan();
    const mo = new MutationObserver(scan);
    mo.observe(document.body, { childList: true, subtree: true });
    return () => { mo.disconnect(); io.disconnect(); };
  }, [selector]);
}

// Counts from 0 up to `target` once, easing out. Shows the final number straight away with reduced motion.
export function useCountUp(target: number, duration = 1200, delay = 0) {
  const [value, setValue] = useState(() => (prefersReducedMotion() ? target : 0));
  useEffect(() => {
    if (prefersReducedMotion()) { setValue(target); return; }
    let raf = 0;
    let start = 0;
    const tick = (t: number) => {
      if (!start) start = t;
      const p = Math.min(1, Math.max(0, (t - start - delay) / duration));
      setValue(Math.round(target * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration, delay]);
  return value;
}
