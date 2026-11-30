import { useEffect, useLayoutEffect, useState } from 'react';
import type React from 'react';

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

// 3D tilt: the element leans toward the mouse (see .tilting in styles.css).
// Only on devices with a real mouse (hover + fine pointer), never on phones or tablets.
// It pauses while the page scrolls: browsers send mouse moves as the page slides under a still
// cursor, and re-tilting on those while scrolling made the card wobble.
export function useTilt(ref: React.RefObject<HTMLElement | null>, maxDeg = 8, deps: unknown[] = []) {
  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion() || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    let raf = 0;
    let scrolledAt = 0;
    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || performance.now() - scrolledAt < 250) return;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const r = el.getBoundingClientRect();
        const x = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
        const y = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height));
        el.classList.add('tilting');
        el.style.transform = `perspective(1000px) rotateX(${((0.5 - y) * maxDeg * 2).toFixed(2)}deg) rotateY(${((x - 0.5) * maxDeg * 2).toFixed(2)}deg)`;
      });
    };
    const leave = () => { cancelAnimationFrame(raf); el.classList.remove('tilting'); el.style.transform = ''; };
    const scrolled = () => { scrolledAt = performance.now(); if (el.classList.contains('tilting')) leave(); };
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerleave', leave);
    window.addEventListener('scroll', scrolled, { passive: true });
    return () => { el.removeEventListener('pointermove', move); el.removeEventListener('pointerleave', leave); window.removeEventListener('scroll', scrolled); leave(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ref, maxDeg, ...deps]);
}

// Click ripple: a ring spreads out from exactly where a .btn was pressed. Installed once for the whole app.
export function useButtonRipple() {
  useEffect(() => {
    if (prefersReducedMotion()) return;
    const down = (e: PointerEvent) => {
      const btn = (e.target as HTMLElement | null)?.closest<HTMLElement>('.btn');
      if (!btn || (btn as HTMLButtonElement).disabled) return;
      const r = btn.getBoundingClientRect();
      const size = Math.max(r.width, r.height);
      const ink = document.createElement('span');
      ink.className = 'ripple';
      ink.setAttribute('aria-hidden', 'true');
      ink.style.cssText = `width:${size}px;height:${size}px;left:${e.clientX - r.left - size / 2}px;top:${e.clientY - r.top - size / 2}px`;
      btn.appendChild(ink);
      setTimeout(() => ink.remove(), 650);
    };
    document.addEventListener('pointerdown', down);
    return () => document.removeEventListener('pointerdown', down);
  }, []);
}
