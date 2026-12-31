import { useEffect, useRef } from 'react';

export function useReveal(selector = '.motion-rise') {
  const rootRef = useRef<HTMLElement | null>(null);
  useEffect(() => {
    document.documentElement.classList.add('js-ready');
    const root = rootRef.current ?? document;
    const els = Array.from(root.querySelectorAll<HTMLElement>(selector));
    if (!('IntersectionObserver' in window)) {
      els.forEach((el) => el.classList.add('is-visible'));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add('is-visible');
            io.unobserve(e.target);
          }
        });
      },
      { threshold: 0.15, rootMargin: '0px' },
    );
    els.forEach((el, i) => {
      el.style.transitionDelay = `${i * 100}ms`;
      io.observe(el);
    });
    return () => io.disconnect();
  }, [selector]);
  return rootRef;
}
