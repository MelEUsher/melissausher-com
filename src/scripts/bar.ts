/** Sticky bar: switch to Navy Raised once the hero leaves the viewport. */
export const initSiteBar = () => {
  const bar = document.querySelector<HTMLElement>('[data-site-bar]');
  const hero = document.getElementById('top');
  if (!bar || !hero || !('IntersectionObserver' in window)) return;

  const observer = new IntersectionObserver(
    ([entry]) => {
      bar.dataset.scrolled = entry && !entry.isIntersecting ? 'true' : 'false';
    },
    { rootMargin: '-64px 0px 0px 0px' },
  );
  observer.observe(hero);
};
