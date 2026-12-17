/**
 * Movement that settles and stops (Wren, Section 8). Everything is visible by
 * default; these effects only switch on when this script runs and the visitor
 * has not asked for reduced motion. Each element animates once.
 */
export const initMotion = () => {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (reduce.matches || !('IntersectionObserver' in window)) return;

  const root = document.documentElement;
  root.classList.add('motion-ok');

  document.querySelectorAll<HTMLElement>('[data-hero-item]').forEach((el, i) => {
    el.style.setProperty('--i', String(i));
  });

  const sections = document.querySelectorAll<HTMLElement>('[data-reveal-section]');
  sections.forEach((section) => {
    section.querySelectorAll<HTMLElement>('[data-reveal-card]').forEach((el, i) => {
      el.style.setProperty('--i', String(i));
    });
  });

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('is-in');
        observer.unobserve(entry.target);
      }
    },
    { threshold: 0.2 },
  );
  sections.forEach((s) => observer.observe(s));

  // If the visitor switches reduced motion on mid-visit, show everything at once.
  reduce.addEventListener('change', (e) => {
    if (!e.matches) return;
    root.classList.remove('motion-ok');
    sections.forEach((s) => s.classList.add('is-in'));
  });
};
