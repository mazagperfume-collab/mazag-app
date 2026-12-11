/* ============================================================
   أدوات مشتركة: تنسيق، أيقونات، رسائل، نوافذ
   ============================================================ */

/* ---------- النصوص ---------- */

export function esc(value) {
  if (value === null || value === undefined) return '';
  return String(value).replace(/[&<>"']/g, (c) => {
    switch (c) {
      case '&':
        return '&amp;';
      case '<':
        return '&lt;';
      case '>':
        return '&gt;';
      case '"':
        return '&quot;';
      default:
        return '&#39;';
    }
  });
}

/* ---------- الأرقام ---------- */

const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';
const FA_DIGITS = '۰۱۲۳۴۵۶۷۸۹';

export function parseNum(value) {
  if (typeof value === 'number') return isFinite(value) ? value : 0;
  if (value === null || value === undefined) return 0;
  let s = String(value).trim();
  if (!s) return 0;
  s = s.replace(/[٠-٩]/g, (d) => String(AR_DIGITS.indexOf(d)));
  s = s.replace(/[۰-۹]/g, (d) => String(FA_DIGITS.indexOf(d)));
  s = s.replace(/[٬,\s\u00a0]/g, '').replace(/٫/g, '.');
  const n = Number(s);
  return isFinite(n) ? n : 0;
}

export function num(value, maxFrac = 2) {
  const n = Number(value);
  if (!isFinite(n)) return '0';
  return n.toLocaleString('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: maxFrac,
  });
}

export const CURRENCY = 'ج.م';

export function money(value, maxFrac = 2) {
  return `${num(value, maxFrac)} ${CURRENCY}`;
}

/** نسبة مئوية بترتيب صحيح في نص عربي */
export function pctHTML(value) {
  const n = Number(value);
  const safe = isFinite(n) ? n : 0;
  return `<span dir="ltr" class="num">${num(safe, 0)}%</span>`;
}

export function pct(value) {
  const n = Number(value);
  if (!isFinite(n)) return '0%';
  return `${num(n, 0)}%`;
}

/* ---------- التواريخ ---------- */

export const MONTHS = [
  'يناير',
  'فبراير',
  'مارس',
  'أبريل',
  'مايو',
  'يونيو',
  'يوليو',
  'أغسطس',
  'سبتمبر',
  'أكتوبر',
  'نوفمبر',
  'ديسمبر',
];

const DAYS = ['الأحد', 'الاتنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];

export function toISO(date) {
  const d = date instanceof Date ? date : new Date(date);
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

export function todayISO() {
  return toISO(new Date());
}

export function parseISO(iso) {
  const parts = String(iso || '').split('-').map((x) => parseInt(x, 10));
  const y = parts[0] || 1970;
  const m = (parts[1] || 1) - 1;
  const d = parts[2] || 1;
  return new Date(y, m, d);
}

export function fmtDate(iso) {
  if (!iso) return '—';
  const d = parseISO(iso);
  if (isNaN(d.getTime())) return '—';
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

export function fmtDateShort(iso) {
  if (!iso) return '—';
  const d = parseISO(iso);
  if (isNaN(d.getTime())) return '—';
  return `${d.getDate()} ${MONTHS[d.getMonth()]}`;
}

export function fmtDayName(iso) {
  const d = parseISO(iso);
  if (isNaN(d.getTime())) return '';
  return DAYS[d.getDay()];
}

export function monthLabel(date = new Date()) {
  return `${MONTHS[date.getMonth()]} ${date.getFullYear()}`;
}

export function monthKey(iso) {
  return String(iso || '').slice(0, 7);
}

/* ---------- متنوع ---------- */

export function uid(prefix = '') {
  return (
    prefix +
    Date.now().toString(36) +
    Math.random().toString(36).slice(2, 8)
  );
}

export function debounce(fn, wait = 220) {
  let t = 0;
  return function debounced(...args) {
    clearTimeout(t);
    t = setTimeout(() => fn.apply(this, args), wait);
  };
}

export function isIOS() {
  const ua = navigator.userAgent || '';
  return /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
}

export function isStandalone() {
  return (
    (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
    window.navigator.standalone === true
  );
}

/* ---------- أيقونات ---------- */

const PATHS = {
  home: '<path d="M3.6 10.6 12 3.8l8.4 6.8V20a1 1 0 0 1-1 1h-4.6v-6.2H9.2V21H4.6a1 1 0 0 1-1-1z"/>',
  box: '<path d="M12 3 3.5 7.4v9.2L12 21l8.5-4.4V7.4z"/><path d="M3.5 7.4 12 11.8l8.5-4.4"/><path d="M12 11.8V21"/>',
  flask: '<path d="M9.5 3h5"/><path d="M10.5 3v5.6L5 18.2A1.9 1.9 0 0 0 6.7 21h10.6a1.9 1.9 0 0 0 1.7-2.8L13.5 8.6V3"/><path d="M7.4 15h9.2"/>',
  receipt:
    '<path d="M6 3.5h12V21l-3-1.9-3 1.9-3-1.9-3 1.9z"/><path d="M9.2 8.2h5.6"/><path d="M9.2 12.2h5.6"/>',
  grid: '<rect x="3.5" y="3.5" width="7" height="7" rx="1.8"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.8"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.8"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.8"/>',
  users:
    '<circle cx="9" cy="8.2" r="3.4"/><path d="M2.8 20.2c0-3.3 2.8-5.4 6.2-5.4s6.2 2.1 6.2 5.4"/><path d="M16.4 5.2a3.2 3.2 0 0 1 0 6"/><path d="M18 14.9c2 .6 3.3 2.2 3.3 4.4"/>',
  settings:
    '<path d="M4 7h10"/><path d="M18 7h2"/><circle cx="16" cy="7" r="2.1"/><path d="M4 17h4"/><path d="M12 17h8"/><circle cx="10" cy="17" r="2.1"/>',
  plus: '<path d="M12 5v14"/><path d="M5 12h14"/>',
  arrowRight: '<path d="M9.5 5.5 16 12l-6.5 6.5"/>',
  chevron: '<path d="M14.5 5.5 8 12l6.5 6.5"/>',
  search: '<circle cx="11" cy="11" r="6.6"/><path d="M16 16l4.2 4.2"/>',
  print:
    '<path d="M7 8.5V3.8h10v4.7"/><path d="M7 17.5H4.6A1.6 1.6 0 0 1 3 15.9v-4.6a2.8 2.8 0 0 1 2.8-2.8h12.4A2.8 2.8 0 0 1 21 11.3v4.6a1.6 1.6 0 0 1-1.6 1.6H17"/><rect x="7" y="13.5" width="10" height="6.7" rx="1"/>',
  trash:
    '<path d="M4.5 6.8h15"/><path d="M9.2 6.8V4.4h5.6v2.4"/><path d="M6.6 6.8 7.5 20a1.4 1.4 0 0 0 1.4 1.3h6.2A1.4 1.4 0 0 0 16.5 20l.9-13.2"/>',
  edit: '<path d="M4 20h4l10.4-10.4a2.2 2.2 0 0 0-3.1-3.1L5 16.9z"/><path d="M14.4 7.6l2.9 2.9"/>',
  check: '<path d="M4.5 12.5 9.5 17.5 20 6.5"/>',
  x: '<path d="M6 6l12 12"/><path d="M18 6 6 18"/>',
  download: '<path d="M12 3.8v11.4"/><path d="M7.6 11l4.4 4.4 4.4-4.4"/><path d="M4.5 20.2h15"/>',
  upload: '<path d="M12 20.2V8.8"/><path d="M7.6 13.2 12 8.8l4.4 4.4"/><path d="M4.5 3.8h15"/>',
  phone:
    '<path d="M8.2 3.5h2.6l1.4 3.6-1.9 1.4a11 11 0 0 0 5.2 5.2l1.4-1.9 3.6 1.4v2.6a2.2 2.2 0 0 1-2.4 2.2A15.5 15.5 0 0 1 6 5.9a2.2 2.2 0 0 1 2.2-2.4z"/>',
  calendar: '<rect x="3.5" y="5" width="17" height="16" rx="2.4"/><path d="M3.5 10h17"/><path d="M8 3v4"/><path d="M16 3v4"/>',
  drop: '<path d="M12 3.2c3.2 4 5.4 6.6 5.4 9.6A5.4 5.4 0 0 1 12 18.2a5.4 5.4 0 0 1-5.4-5.4c0-3 2.2-5.6 5.4-9.6z"/>',
  wallet:
    '<rect x="3" y="6" width="18" height="13.5" rx="2.6"/><path d="M3 10h18"/><circle cx="16.8" cy="14.4" r="1.2"/>',
  bag: '<path d="M5.5 7.5h13l1.2 12a1.6 1.6 0 0 1-1.6 1.8H5.9a1.6 1.6 0 0 1-1.6-1.8z"/><path d="M9 10V6.6a3 3 0 0 1 6 0V10"/>',
  info: '<circle cx="12" cy="12" r="8.6"/><path d="M12 11v5.4"/><path d="M12 7.9h.01"/>',
  refresh: '<path d="M20 12a8 8 0 1 1-2.6-5.9"/><path d="M20 4.4V9h-4.6"/>',
  sparkle: '<path d="M12 3.5l1.9 5.1 5.1 1.9-5.1 1.9L12 17.5l-1.9-5.1L5 10.5l5.1-1.9z"/>',
  filter: '<path d="M4 6h16"/><path d="M7 12h10"/><path d="M10 18h4"/>',
};

export function icon(name, cls = '') {
  const body = PATHS[name] || PATHS.info;
  const klass = cls ? ` class="${cls}"` : '';
  return `<svg${klass} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${body}</svg>`;
}

/* ---------- رسائل قصيرة ---------- */

export function toast(message, type = '') {
  const root = document.getElementById('toast-root');
  if (!root) return;
  const el = document.createElement('div');
  el.className = `toast${type === 'error' ? ' is-error' : ''}`;
  el.textContent = message;
  root.appendChild(el);
  setTimeout(() => {
    el.style.transition = 'opacity .2s ease';
    el.style.opacity = '0';
    setTimeout(() => el.remove(), 220);
  }, 2100);
}

/* ---------- النوافذ ---------- */

function sheetRoot() {
  return document.getElementById('sheet-root');
}

export function closeSheet() {
  const root = sheetRoot();
  if (!root) return;
  root.innerHTML = '';
  document.body.classList.remove('no-scroll');
}

function onEscape(handler) {
  const fn = (e) => {
    if (e.key === 'Escape') handler();
  };
  document.addEventListener('keydown', fn);
  return () => document.removeEventListener('keydown', fn);
}

/**
 * نافذة سفلية بنموذج.
 * onSubmit(form) ترجع false لإبقاء النافذة مفتوحة، أو أي قيمة أخرى للإغلاق.
 */
export function openSheet(opts) {
  const {
    title,
    subtitle = '',
    content = '',
    submitLabel = 'حفظ',
    cancelLabel = 'إلغاء',
    danger = false,
    onSubmit = null,
    onMount = null,
  } = opts || {};

  return new Promise((resolve) => {
    closeSheet();
    const root = sheetRoot();
    if (!root) {
      resolve(false);
      return;
    }
    root.innerHTML = `
      <div class="sheet-backdrop" data-close="1"></div>
      <div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(title || '')}">
        <form class="sheet-form" novalidate>
          <div class="sheet-grab"></div>
          <div class="sheet-head">
            <h2>${esc(title || '')}</h2>
            <button class="icon-btn" type="button" data-close="1" aria-label="إغلاق">${icon('x')}</button>
          </div>
          <div class="sheet-body">
            ${subtitle ? `<p class="note" style="margin:0 0 12px">${esc(subtitle)}</p>` : ''}
            ${content}
          </div>
          <div class="sheet-foot">
            ${
              submitLabel
                ? `<button class="btn btn-block ${danger ? 'btn-danger' : 'btn-primary'}" type="submit">${esc(
                    submitLabel
                  )}</button>`
                : ''
            }
            <button class="btn btn-ghost btn-block" type="button" data-close="1">${esc(cancelLabel)}</button>
          </div>
        </form>
      </div>`;

    document.body.classList.add('no-scroll');
    const form = root.querySelector('form');
    let settled = false;
    const finish = (value) => {
      if (settled) return;
      settled = true;
      offEsc();
      closeSheet();
      resolve(value);
    };
    const offEsc = onEscape(() => finish(false));

    root.querySelectorAll('[data-close]').forEach((el) => {
      el.addEventListener('click', () => finish(false));
    });

    let busy = false;
    const submitBtn = form.querySelector('button[type="submit"]');

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (busy) return;
      if (!onSubmit) {
        finish(true);
        return;
      }
      busy = true;
      if (submitBtn) submitBtn.setAttribute('aria-busy', 'true');
      let result;
      try {
        result = await onSubmit(form);
      } catch (err) {
        console.error(err);
        toast(err && err.message ? err.message : 'حصل خطأ غير متوقع', 'error');
        busy = false;
        if (submitBtn) submitBtn.removeAttribute('aria-busy');
        return;
      }
      busy = false;
      if (submitBtn) submitBtn.removeAttribute('aria-busy');
      if (result === false) return;
      finish(result === undefined ? true : result);
    });

    if (onMount) {
      try {
        onMount(form);
      } catch (err) {
        console.error(err);
      }
    }
  });
}

/** قائمة إجراءات لنفس العنصر */
export function openMenu(title, items, subtitle = '') {
  return new Promise((resolve) => {
    closeSheet();
    const root = sheetRoot();
    if (!root) {
      resolve(false);
      return;
    }
    const buttons = items
      .map(
        (item, i) => `
        <button class="menu-item ${item.danger ? 'is-danger' : ''}" type="button" data-i="${i}">
          ${icon(item.icon || 'info')}
          <span>${esc(item.label)}${item.sub ? `<small>${esc(item.sub)}</small>` : ''}</span>
        </button>`
      )
      .join('');

    root.innerHTML = `
      <div class="sheet-backdrop" data-close="1"></div>
      <div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(title || '')}">
        <div class="sheet-form">
          <div class="sheet-grab"></div>
          <div class="sheet-head">
            <h2>${esc(title || '')}</h2>
            <button class="icon-btn" type="button" data-close="1" aria-label="إغلاق">${icon('x')}</button>
          </div>
          <div class="sheet-body">
            ${subtitle ? `<p class="note" style="margin:0 0 12px">${esc(subtitle)}</p>` : ''}
            <div class="menu-list">${buttons}</div>
          </div>
          <div class="sheet-foot">
            <button class="btn btn-ghost btn-block" type="button" data-close="1">إلغاء</button>
          </div>
        </div>
      </div>`;

    document.body.classList.add('no-scroll');
    let settled = false;
    const finish = (value) => {
      if (settled) return;
      settled = true;
      offEsc();
      closeSheet();
      resolve(value);
    };
    const offEsc = onEscape(() => finish(false));

    root.querySelectorAll('[data-close]').forEach((el) => {
      el.addEventListener('click', () => finish(false));
    });

    root.querySelectorAll('.menu-item').forEach((btn) => {
      btn.addEventListener('click', () => {
        const item = items[Number(btn.dataset.i)];
        finish(true);
        if (item && typeof item.onClick === 'function') {
          setTimeout(() => item.onClick(), 60);
        }
      });
    });
  });
}

/** تأكيد بسيط */
export function confirmDialog(opts) {
  const {
    title = 'متأكد؟',
    message = '',
    confirmLabel = 'تأكيد',
    cancelLabel = 'إلغاء',
    danger = true,
  } = opts || {};

  return new Promise((resolve) => {
    const wrap = document.createElement('div');
    wrap.className = 'modal';
    wrap.innerHTML = `
      <div class="modal-card" role="dialog" aria-modal="true" aria-label="${esc(title)}">
        <h2 class="modal-title">${esc(title)}</h2>
        ${message ? `<p class="modal-text">${esc(message)}</p>` : ''}
        <div class="modal-actions">
          <button class="btn ${danger ? 'btn-danger' : 'btn-primary'}" type="button" data-yes="1">${esc(
      confirmLabel
    )}</button>
          <button class="btn btn-ghost" type="button" data-no="1">${esc(cancelLabel)}</button>
        </div>
      </div>`;

    document.body.appendChild(wrap);
    document.body.classList.add('no-scroll');

    const done = (value) => {
      offEsc();
      wrap.remove();
      document.body.classList.remove('no-scroll');
      resolve(value);
    };
    const offEsc = onEscape(() => done(false));

    wrap.querySelector('[data-yes]').addEventListener('click', () => done(true));
    wrap.querySelector('[data-no]').addEventListener('click', () => done(false));
    wrap.addEventListener('click', (e) => {
      if (e.target === wrap) done(false);
    });
  });
}

/* ---------- قراءة حقول النموذج ---------- */

export function fieldValue(form, name, fallback = '') {
  const el = form.elements[name];
  if (!el) return fallback;
  if (el.type === 'checkbox') return !!el.checked;
  const v = String(el.value || '').trim();
  return v === '' ? fallback : v;
}

export function fieldNum(form, name, fallback = 0) {
  const el = form.elements[name];
  if (!el) return fallback;
  const raw = String(el.value || '').trim();
  if (raw === '') return fallback;
  return parseNum(raw);
}

export function setError(form, name, message) {
  const el = form.elements[name];
  if (!el) return;
  const field = el.closest('.field') || el.parentElement;
  if (!field) return;
  const old = field.querySelector('.error');
  if (old) old.remove();
  if (message) {
    el.setAttribute('aria-invalid', 'true');
    const div = document.createElement('div');
    div.className = 'error';
    div.textContent = message;
    field.appendChild(div);
  } else {
    el.removeAttribute('aria-invalid');
  }
}

export function clearErrors(form) {
  form.querySelectorAll('.error').forEach((e) => e.remove());
  form.querySelectorAll('[aria-invalid]').forEach((e) => e.removeAttribute('aria-invalid'));
}

/* ---------- خيارات القوائم ---------- */

export function options(list, selected, placeholder = '') {
  const head =
    placeholder !== null && placeholder !== undefined && placeholder !== ''
      ? `<option value="">${esc(placeholder)}</option>`
      : '';
  return (
    head +
    list
      .map(
        (opt) =>
          `<option value="${esc(opt.value)}"${String(opt.value) === String(selected) ? ' selected' : ''}>${esc(
            opt.label
          )}</option>`
      )
      .join('')
  );
}
