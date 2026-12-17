/** Every Contact Me goes to the one inline form and puts focus in its first field. */
export const goToContact = () => {
  const target = document.getElementById('contact');
  if (!target) return;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  const field = document.getElementById('contact-name') ?? document.getElementById('contact-heading');
  if (field) {
    if (!field.hasAttribute('tabindex') && !(field instanceof HTMLInputElement)) field.setAttribute('tabindex', '-1');
    field.focus({ preventScroll: true });
  }
  if (location.hash !== '#contact') history.replaceState(null, '', '#contact');
};

export const initContactLinks = () => {
  document.addEventListener('click', (event) => {
    const link = (event.target as Element | null)?.closest<HTMLAnchorElement>('[data-contact-link]');
    if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey) return;
    event.preventDefault();
    const dialog = link.closest('dialog');
    if (dialog?.open) {
      dialog.dataset.skipFocusReturn = '1';
      dialog.close();
    }
    goToContact();
  });
};
