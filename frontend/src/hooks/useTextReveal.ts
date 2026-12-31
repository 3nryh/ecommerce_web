import { useEffect } from 'react';

export function useTextReveal() {
  useEffect(() => {
    document.documentElement.classList.add('js-ready');
    const selector = '.text-rise';
    const observed = new WeakSet<Element>();
    const reveal = (el: Element) => {
      if (observed.has(el)) return;
      observed.add(el);
      const io = new IntersectionObserver(
        (entries) => {
          entries.forEach((e) => {
            if (e.isIntersecting) {
              e.target.classList.add('is-visible');
              setTimeout(() => e.target.classList.add('is-visible'), 1500);
              io.unobserve(e.target);
            }
          });
        },
        { threshold: 0.15 },
      );
      io.observe(el);
    };
    const scan = () => {
      document.querySelectorAll(selector).forEach(reveal);
    };
    scan();
    const mo = new MutationObserver(scan);
    mo.observe(document.body, { childList: true, subtree: true });
    return () => mo.disconnect();
  }, []);
  return null;
}
