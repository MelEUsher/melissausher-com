/**
 * Contact form states (Wren, Section 11): validation on Send, then on blur;
 * an error summary that takes focus; Sending; Sent; Not sent. Without this
 * script the form posts normally and the endpoint redirects to a plain page.
 */
type FieldName = 'name' | 'email' | 'message';
const FIELDS: FieldName[] = ['name', 'email', 'message'];
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const initContactForm = () => {
  const form = document.querySelector<HTMLFormElement>('[data-contact-form]');
  if (!form) return;
  const root = form.closest<HTMLElement>('[data-contact-form-root]')!;
  const msg = form.dataset;

  form.noValidate = true;

  const summary = form.querySelector<HTMLElement>('[data-error-summary]')!;
  const summaryTitle = form.querySelector<HTMLElement>('[data-error-summary-title]')!;
  const summaryList = form.querySelector<HTMLElement>('[data-error-summary-list]')!;
  const failed = form.querySelector<HTMLElement>('[data-send-failed]')!;
  const button = form.querySelector<HTMLButtonElement>('[data-send-button]')!;
  const label = form.querySelector<HTMLElement>('[data-send-label]')!;
  const dots = form.querySelector<HTMLElement>('[data-send-dots]')!;
  const status = form.querySelector<HTMLElement>('[data-send-status]')!;
  const sent = root.querySelector<HTMLElement>('[data-sent]')!;

  const input = (name: FieldName) => form.elements.namedItem(name) as HTMLInputElement | HTMLTextAreaElement;
  const errorEl = (name: FieldName) => document.getElementById(`contact-${name}-error`)!;

  let attempted = false;
  let sending = false;

  const problem = (name: FieldName): string | null => {
    const value = input(name).value.trim();
    if (name === 'name') return value ? null : msg.msgName!;
    if (name === 'email') return EMAIL.test(value) && value.length <= 254 ? null : msg.msgEmail!;
    return value ? null : msg.msgMessage!;
  };

  const showFieldError = (name: FieldName, text: string | null) => {
    const el = input(name);
    const err = errorEl(name);
    const wrapper = el.closest('.field');
    if (text) {
      el.setAttribute('aria-invalid', 'true');
      el.setAttribute('aria-describedby', err.id);
      err.querySelector('span')!.textContent = text;
      err.hidden = false;
      wrapper?.classList.add('field--error');
    } else {
      el.removeAttribute('aria-invalid');
      el.removeAttribute('aria-describedby');
      err.hidden = true;
      wrapper?.classList.remove('field--error');
    }
  };

  const renderSummary = (errors: Array<[FieldName, string]>) => {
    if (!errors.length) {
      summary.hidden = true;
      return;
    }
    summaryTitle.textContent =
      errors.length === 1 ? msg.msgSummaryOne! : msg.msgSummaryMany!.replace('{count}', String(errors.length));
    summaryList.replaceChildren(
      ...errors.map(([name, text]) => {
        const li = document.createElement('li');
        const a = document.createElement('a');
        a.href = `#contact-${name}`;
        a.textContent = text;
        a.addEventListener('click', (e) => {
          e.preventDefault();
          input(name).focus();
        });
        li.append(a);
        return li;
      }),
    );
    summary.hidden = false;
  };

  const validateAll = () => {
    const errors: Array<[FieldName, string]> = [];
    for (const name of FIELDS) {
      const text = problem(name);
      showFieldError(name, text);
      if (text) errors.push([name, text]);
    }
    return errors;
  };

  // After the first Send, a field rechecks when the visitor leaves it. If the
  // field was left by pressing the pointer on something (usually Send), wait
  // until the press ends: clearing an error mid-click moves the button out from
  // under the pointer and the click is lost.
  let pointerDown = false;
  const pending = new Set<FieldName>();
  const recheck = (name: FieldName) => {
    showFieldError(name, problem(name));
    const remaining = FIELDS.map((n) => [n, problem(n)] as const).filter((e): e is [FieldName, string] => !!e[1]);
    if (summary.hidden === false) renderSummary(remaining);
  };
  const flush = () => {
    pointerDown = false;
    // Let the click (and a submit it triggers) run first.
    window.setTimeout(() => {
      if (!sending) pending.forEach(recheck);
      pending.clear();
    }, 0);
  };
  document.addEventListener('pointerdown', () => (pointerDown = true), true);
  document.addEventListener('pointerup', flush, true);
  document.addEventListener('pointercancel', flush, true);

  for (const name of FIELDS) {
    input(name).addEventListener('blur', () => {
      if (!attempted || sending) return;
      if (pointerDown) pending.add(name);
      else recheck(name);
    });
  }

  const setSending = (on: boolean) => {
    sending = on;
    button.setAttribute('aria-disabled', String(on));
    label.textContent = on ? 'Sending' : 'Send';
    dots.hidden = !on;
    for (const name of FIELDS) input(name).readOnly = on;
    status.textContent = on ? msg.msgSending! : '';
  };

  const showFailed = () => {
    failed.textContent = msg.msgFailed!;
    failed.hidden = false;
    failed.focus();
  };

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (sending) return;
    attempted = true;
    failed.hidden = true;

    const errors = validateAll();
    renderSummary(errors);
    if (errors.length) {
      summary.focus();
      return;
    }

    setSending(true);
    const body = Object.fromEntries(
      ['name', 'email', 'message', 'website'].map((k) => [k, (form.elements.namedItem(k) as HTMLInputElement).value]),
    );

    let ok = false;
    try {
      const res = await fetch(form.action, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(body),
      });
      ok = res.ok;
    } catch {
      ok = false;
    }

    setSending(false);
    if (!ok) {
      showFailed();
      return;
    }

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const finish = () => {
      form.hidden = true;
      sent.hidden = false;
      sent.focus();
    };
    if (reduce) {
      finish();
    } else {
      form.classList.add('is-leaving');
      window.setTimeout(finish, 250);
    }
  });
};
