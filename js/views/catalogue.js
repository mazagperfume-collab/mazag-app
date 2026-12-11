import { state } from '../store.js';
import { setPendingBlend } from '../pending.js';
import { esc, icon, num, toast } from '../util.js';

let cache = null;
let loading = null;

let query = '';
let genderFilter = 'الكل';
let seasonFilter = 'الكل';
let familyFilter = 'الكل';

async function loadCatalogue() {
  if (cache) return cache;
  if (loading) return loading;
  loading = (async () => {
    const response = await fetch('./data/catalogue.json', { cache: 'no-cache' });
    if (!response.ok) throw new Error('تعذر تحميل ملف الكتالوج');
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

function notesText(list) {
  return Array.isArray(list) ? list.filter(Boolean).join('، ') : '';
}

function matches(item) {
  if (genderFilter !== 'الكل' && item.gender !== genderFilter) return false;
  if (seasonFilter !== 'الكل' && item.season !== seasonFilter) return false;
  if (familyFilter !== 'الكل' && item.family !== familyFilter) return false;
  if (!query) return true;
  const q = query.trim().toLowerCase();
  if (!q) return true;
  const haystack = [
    item.name_ar,
    item.name_en,
    item.house,
    item.family,
    item.gender,
    item.season,
    item.occasion,
    notesText(item.notes && item.notes.top),
    notesText(item.notes && item.notes.heart),
    notesText(item.notes && item.notes.base),
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();
  return haystack.includes(q);
}

function cardHTML(item, index) {
  const chips =
    (item.house ? `<span class="badge badge-brand">${esc(item.house)}</span>` : '') +
    [item.gender, item.family, item.season, item.occasion]
      .filter(Boolean)
      .map((value) => `<span class="badge badge-soft">${esc(value)}</span>`)
      .join('');

  const noteRow = (label, list) => {
    const text = notesText(list);
    if (!text) return '';
    return `<div class="note-line"><span class="note-key">${esc(label)}</span><span class="note-val">${esc(
      text
    )}</span></div>`;
  };

  const oilPrice =
    Number(item.oil_price_egp_per_kg) > 0
      ? `<b class="num">${num(item.oil_price_egp_per_kg)} ج.م</b><span>سعر الزيت للكيلو</span>`
      : '';
  const originalPrice =
    Number(item.original_price_egp) > 0
      ? `<b class="num">${num(item.original_price_egp)} ج.م</b><span>سعر الأصل في السوق</span>`
      : '';

  return `
    <article class="card cat-card">
      <div class="cat-head">
        <div style="flex:1 1 auto;min-width:0">
          <h3 class="cat-title">${esc(item.name_ar || '')}</h3>
          ${item.name_en ? `<div class="cat-en">${esc(item.name_en)}</div>` : ''}
        </div>
      </div>

      <div class="cat-chips">${chips}</div>

      <div class="notes-grid">
        ${noteRow('المقدمة', item.notes && item.notes.top)}
        ${noteRow('القلب', item.notes && item.notes.heart)}
        ${noteRow('القاعدة', item.notes && item.notes.base)}
        ${item.longevity ? noteRow('الثبات', [item.longevity]) : ''}
      </div>

      <div class="cat-foot">
        <div class="cat-price">${oilPrice}${originalPrice}</div>
        <button class="btn btn-quiet btn-sm" type="button" data-start="${index}">${icon(
    'flask'
  )} ابدأ تركيبة</button>
      </div>
    </article>`;
}

export default {
  async render(ctx) {
    const { root, go } = ctx;

    root.innerHTML = `
      <div class="screen">
        <div class="section-head" style="margin-top:10px">
          <span class="note" id="catCount">بيتحمّل…</span>
        </div>

        <div class="search">
          <span class="search-icon">${icon('search')}</span>
          <input type="search" id="catSearch" placeholder="دوّر باسم العطر أو الماركة أو النوتة…" value="${esc(
            query
          )}" autocomplete="off" enterkeyhint="search">
        </div>

        <div class="chips" id="catGenderChips">
          ${['الكل', 'رجالي', 'نسائي', 'مشترك']
            .map(
              (value) =>
                `<button class="chip" type="button" data-gender="${esc(value)}" aria-pressed="${
                  genderFilter === value
                }">${esc(value)}</button>`
            )
            .join('')}
        </div>

        <div class="chips" id="catSeasonChips">
          ${['الكل', 'الصيف', 'الشتاء', 'كل السنة']
            .map(
              (value) =>
                `<button class="chip" type="button" data-season="${esc(value)}" aria-pressed="${
                  seasonFilter === value
                }">${esc(value)}</button>`
            )
            .join('')}
        </div>

        <label class="field" style="margin-bottom:12px">
          <select id="catFamily"><option value="الكل">كل العائلات العطرية</option></select>
        </label>

        <div id="catList"></div>
      </div>`;

    const screen = root.querySelector('.screen');
    const listEl = screen.querySelector('#catList');
    const countEl = screen.querySelector('#catCount');
    const searchEl = screen.querySelector('#catSearch');
    const familyEl = screen.querySelector('#catFamily');

    let data = [];
    let currentRows = [];

    const paint = () => {
      const rows = data.filter(matches);
      currentRows = rows;
      countEl.innerHTML = `${num(rows.length)} من ${num(data.length)} عطر${
        state.blends.length ? ` • ${num(state.blends.length)} تركيبة مسجلة` : ''
      }`;
      listEl.innerHTML = rows.length
        ? `<div class="stack">${rows.map((item, index) => cardHTML(item, index)).join('')}</div>`
        : `<div class="empty">
            <div class="empty-title">مفيش نتائج</div>
            <p class="empty-text">جرّب كلمة تانية أو شيل الفلاتر.</p>
          </div>`;
    };

    searchEl.addEventListener('input', () => {
      query = searchEl.value;
      paint();
    });

    screen.querySelector('#catGenderChips').addEventListener('click', (event) => {
      const chip = event.target.closest('[data-gender]');
      if (!chip) return;
      genderFilter = chip.dataset.gender;
      screen.querySelectorAll('[data-gender]').forEach((el) => {
        el.setAttribute('aria-pressed', String(el.dataset.gender === genderFilter));
      });
      paint();
    });

    screen.querySelector('#catSeasonChips').addEventListener('click', (event) => {
      const chip = event.target.closest('[data-season]');
      if (!chip) return;
      seasonFilter = chip.dataset.season;
      screen.querySelectorAll('[data-season]').forEach((el) => {
        el.setAttribute('aria-pressed', String(el.dataset.season === seasonFilter));
      });
      paint();
    });

    familyEl.addEventListener('change', () => {
      familyFilter = familyEl.value;
      paint();
    });

    listEl.addEventListener('click', (event) => {
      const btn = event.target.closest('[data-start]');
      if (!btn) return;
      const item = currentRows[Number(btn.dataset.start)];
      if (!item) return;
      const bits = [item.house, item.family, item.gender].filter(Boolean);
      setPendingBlend({
        name: item.name_ar || item.name_en || '',
        oilPricePerKg: Number(item.oil_price_egp_per_kg) > 0 ? item.oil_price_egp_per_kg : 0,
        notes: bits.join(' • '),
        source: { name_en: item.name_en || '', house: item.house || '', family: item.family || '' },
      });
      go('blends', { new: '1' });
    });

    try {
      data = await loadCatalogue();
      const families = [...new Set(data.map((item) => item.family).filter(Boolean))].sort((a, b) =>
        a.localeCompare(b, 'ar')
      );
      familyEl.innerHTML =
        `<option value="الكل">كل العائلات العطرية</option>` +
        families
          .map(
            (family) =>
              `<option value="${esc(family)}"${
                family === familyFilter ? ' selected' : ''
              }>${esc(family)}</option>`
          )
          .join('');
      paint();
    } catch (error) {
      console.error(error);
      countEl.textContent = '';
      listEl.innerHTML = `<div class="empty">
          <div class="empty-title">الكتالوج مش راضي يتحمل</div>
          <p class="empty-text">${esc(
            error && error.message ? error.message : ''
          )} — اتأكد إنك فاتح التطبيق من النت مرة واحدة على الأقل.</p>
          <button class="btn btn-primary" type="button" data-retry="1">${icon(
            'refresh'
          )} حاول تاني</button>
        </div>`;
      listEl.querySelector('[data-retry]')?.addEventListener('click', async () => {
        listEl.innerHTML = '<div class="note" style="padding:16px 0">بيتحمّل…</div>';
        try {
          data = await loadCatalogue();
          paint();
        } catch (err) {
          toast('لسه مش راضي يتحمل', 'error');
        }
      });
    }
  },
};
