/* ============================================================
   مزاج — زيوت ومركزات الموردين (جولدن مان / أبرشيم / EL)
   ============================================================ */

import { esc, icon, num } from '../util.js';

let cache = null;
let loading = null;

let query = '';
let supplier = 'الكل';
let shown = 60;

const SUPPLIERS = [
  { id: 'الكل', label: 'كل الموردين' },
  { id: 'GM', label: 'جولدن مان' },
  { id: 'ib', label: 'أبرشيم' },
  { id: 'EL', label: 'EL' },
];

const PAGE = 60;

async function loadOils() {
  if (cache) return cache;
  if (loading) return loading;
  loading = (async () => {
    const response = await fetch('./data/oils.json', { cache: 'no-cache' });
    if (!response.ok) throw new Error('تعذر تحميل ملف الزيوت');
    const data = await response.json();
    cache = Array.isArray(data) ? data : [];
    return cache;
  })();
  try {
    return await loading;
  } finally {
    loading = null;
  }
}

function haystack(item) {
  return `${item.a || ''} ${item.e || ''} ${item.c || ''} ${item.s || ''}`.toLowerCase();
}

function filtered() {
  if (!cache) return [];
  const q = query.trim().toLowerCase();
  return cache.filter((item) => {
    if (supplier !== 'الكل' && item.s !== supplier) return false;
    if (!q) return true;
    return haystack(item).includes(q);
  });
}

function rowHTML(item) {
  const name = item.a || item.e || '—';
  const sub = item.a && item.e ? item.e : '';
  return `
    <article class="card cat-card">
      <div class="cat-head">
        <div style="flex:1 1 auto;min-width:0">
          <h3 class="cat-title">${esc(name)}</h3>
          ${sub ? `<div class="cat-en">${esc(sub)}</div>` : ''}
        </div>
      </div>
      <div class="cat-chips">
        ${item.s ? `<span class="badge badge-brand">${esc(item.s === 'GM' ? 'جولدن مان' : item.s === 'ib' ? 'أبرشيم' : item.s)}</span>` : ''}
        ${item.c ? `<span class="badge badge-soft">${esc(item.c)}</span>` : ''}
      </div>
      <div class="cat-foot">
        <div class="cat-price"><b class="num">${num(item.p)}</b><span>السعر</span></div>
      </div>
    </article>`;
}

export default {
  async render(ctx) {
    const { root } = ctx;
    shown = PAGE;
    root.innerHTML = `
      <div class="screen">
        <div class="search">
          <span class="search-icon">${icon('search')}</span>
          <input type="search" id="oilSearch" placeholder="دوّر بالاسم أو الكود…" value="${esc(
            query
          )}" autocomplete="off" enterkeyhint="search">
        </div>

        <div class="chips" id="oilSupplierChips">
          ${SUPPLIERS.map(
            (s) =>
              `<button class="chip" type="button" data-supplier="${esc(s.id)}" aria-pressed="${
                supplier === s.id
              }">${esc(s.label)}</button>`
          ).join('')}
        </div>

        <div class="section-head" style="margin-top:10px">
          <span class="note" id="oilCount"></span>
        </div>

        <div id="oilList"></div>
        <div id="oilMore" style="padding:14px 0 28px;text-align:center"></div>
      </div>`;

    const listEl = root.querySelector('#oilList');
    const countEl = root.querySelector('#oilCount');
    const moreEl = root.querySelector('#oilMore');
    const searchEl = root.querySelector('#oilSearch');
    const chipsEl = root.querySelector('#oilSupplierChips');

    function paint() {
      if (!cache) return;
      const rows = filtered();
      const slice = rows.slice(0, shown);
      listEl.innerHTML = slice.length
        ? slice.map(rowHTML).join('')
        : `<div class="empty"><div class="empty-title">مفيش نتايج</div><p class="empty-text">جرّب اسم تاني أو غيّر المورد.</p></div>`;
      countEl.textContent = `${num(rows.length)} صنف${supplier === 'الكل' ? '' : ' — ' + (SUPPLIERS.find((s) => s.id === supplier) || {}).label}`;
      moreEl.innerHTML =
        rows.length > slice.length
          ? `<button class="btn btn-quiet" type="button" id="oilMoreBtn">عرض ${Math.min(
              PAGE,
              rows.length - slice.length
            )} كمان</button>`
          : '';
      moreEl.querySelector('#oilMoreBtn')?.addEventListener('click', () => {
        shown += PAGE;
        paint();
      });
    }

    chipsEl.querySelectorAll('[data-supplier]').forEach((btn) => {
      btn.addEventListener('click', () => {
        supplier = btn.dataset.supplier;
        shown = PAGE;
        chipsEl.querySelectorAll('[data-supplier]').forEach((b) => {
          b.setAttribute('aria-pressed', String(b.dataset.supplier === supplier));
        });
        paint();
      });
    });

    let timer = 0;
    searchEl.addEventListener('input', () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        query = searchEl.value;
        shown = PAGE;
        paint();
      }, 120);
    });

    try {
      await loadOils();
      paint();
    } catch (error) {
      countEl.textContent = '';
      listEl.innerHTML = `<div class="empty">
          <div class="empty-title">ملف الزيوت مش راضي يتحمل</div>
          <p class="empty-text">${esc(error && error.message ? error.message : '')}</p>
        </div>`;
    }
  },
};
