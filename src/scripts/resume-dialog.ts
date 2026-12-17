/**
 * The resume window (Wren, Section 5). "View My Resume" and the Resume tab are
 * real links to the resume page; with JavaScript they open this dialog instead
 * and load the article from that page, so the address is never in the
 * showcase page's own markup.
 */
const isIOS = () =>
  /iPad|iPhone|iPod/.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

/** Shift heading levels so the inserted resume sits under the dialog's H2. */
const demoteHeadings = (root: Element, by: number) => {
  root.querySelectorAll('h1, h2, h3, h4').forEach((h) => {
    const level = Math.min(6, Number(h.tagName[1]) + by);
    const next = document.createElement(`h${level}`);
    for (const attr of Array.from(h.attributes)) next.setAttribute(attr.name, attr.value);
    next.append(...Array.from(h.childNodes));
    h.replaceWith(next);
  });
};

export const initResumeDialog = () => {
  const dialog = document.querySelector<HTMLDialogElement>('#resume-dialog');
  if (!dialog || typeof dialog.showModal !== 'function') return;

  const src = dialog.dataset.resumeSrc!;
  const body = dialog.querySelector<HTMLElement>('[data-resume-body]')!;
  const status = dialog.querySelector<HTMLElement>('[data-resume-status]')!;
  let opener: HTMLElement | null = null;
  let loaded: Promise<void> | null = null;

  const load = () => {
    loaded ??= fetch(src, { credentials: 'same-origin' })
      .then((res) => {
        if (!res.ok) throw new Error(`Resume request failed: ${res.status}`);
        return res.text();
      })
      .then((html) => {
        const doc = new DOMParser().parseFromString(html, 'text/html');
        const article = doc.querySelector('#resume');
        if (!article) throw new Error('Resume article not found');
        const node = document.importNode(article, true);
        demoteHeadings(node, 2);
        status.remove();
        body.append(node);
      })
      .catch(() => {
        loaded = null;
        status.textContent = 'The resume did not load. ';
        const link = document.createElement('a');
        link.href = src;
        link.textContent = 'Open the resume page.';
        status.append(link);
      });
    return loaded;
  };

  const open = (from: HTMLElement | null) => {
    opener = from;
    dialog.showModal();
    void load();
  };

  const close = () => {
    if (dialog.open) dialog.close();
  };

  dialog.addEventListener('close', () => {
    // Contact Me in the footer moves focus to the form itself.
    if (dialog.dataset.skipFocusReturn) {
      delete dialog.dataset.skipFocusReturn;
      return;
    }
    opener?.focus();
  });

  document.addEventListener('click', (event) => {
    const trigger = (event.target as Element | null)?.closest<HTMLElement>('[data-open-resume]');
    if (!trigger || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    open(trigger);
  });

  dialog.querySelector('[data-resume-close]')?.addEventListener('click', close);

  // A click on the dimmed page (the dialog's own box, outside the panel) closes it.
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) close();
  });

  // Mobile: a swipe down on the header closes the sheet.
  const header = dialog.querySelector<HTMLElement>('[data-resume-swipe]');
  let startY: number | null = null;
  header?.addEventListener('touchstart', (e) => (startY = e.touches[0]?.clientY ?? null), { passive: true });
  header?.addEventListener('touchend', (e) => {
    const endY = e.changedTouches[0]?.clientY;
    if (startY !== null && endY !== undefined && endY - startY > 60) close();
    startY = null;
  });

  // Print the resume page itself, so the output uses the same print stylesheet as the PDF.
  const printButton = dialog.querySelector<HTMLButtonElement>('[data-resume-print]');
  printButton?.addEventListener('click', () => {
    if (isIOS()) {
      window.open(src, '_blank', 'noopener');
      return;
    }
    const frame = document.createElement('iframe');
    frame.title = 'Resume for printing';
    frame.setAttribute('aria-hidden', 'true');
    frame.tabIndex = -1;
    frame.className = 'print-frame';
    frame.src = src;
    frame.addEventListener('load', () => {
      const win = frame.contentWindow;
      if (!win) return;
      win.addEventListener('afterprint', () => frame.remove(), { once: true });
      win.focus();
      win.print();
      // print() returns when the print dialog closes. Bring focus back so
      // Escape and Tab work in the resume window again.
      printButton.focus();
    });
    document.body.append(frame);
  });
};
