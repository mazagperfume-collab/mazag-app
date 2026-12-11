import { state, saveItem, deleteItem } from '../store.js';
import * as calc from '../calc.js';
import {
  esc,
  icon,
  money,
  num,
  openSheet,
  openMenu,
  confirmDialog,
  toast,
  fieldValue,
  fieldNum,
  setError,
  clearErrors,
  options,
} from '../util.js';

const ITEM_TYPES = ['زيت', 'كحول', 'برطمان', 'علبة', 'استيكر'];
const UNITS = ['قطعة', 'جرام', 'كيلو', 'مل', 'لتر'];

let query = '';
let typeFilter = 'الكل';

function clearNewParam() {
  if (location.hash.includes('new=1')) {
    history.replaceState(null, '', `${location.pathname}${location.search}#/stock`);
  }
}

function matches(item) {
  if (typeFilter !== 'الكل' && item.type !== typeFilter) return false;
  if (!query) return true;
  const q = query.trim().toLowerCase();
  return (
    String(item.name || '').toLowerCase().includes(q) ||
    String(item.type || '').toLowerCase().includes(q)
  );
}

function rowHTML(item) {
  const low = calc.isLow(item);
  return `
    <button class="row" type="button" data-item="${esc(item.id)}">
      <div class="row-thumb${low ? '' : ' is-alt'}">${esc(String(item.type || '').slice(0, 1))}</div>
      <div class="row-main">
        <div class="row-title">${esc(item.name)}</div>
        <div class="row-sub">${esc(item.type)} • ${num(item.qty)} ${esc(item.unit)} • ${money(
    item.unitCost
  )} / ${esc(item.unit)}</div>
      </div>
      <div class="row-end">
        <div class="row-amount">${num(item.qty)}<span class="cur">${esc(item.unit)}</span></div>
        ${low ? '<span class="badge badge-low">ناقص</span>' : ''}
      </div>
    </button>`;
}

function emptyHTML() {
  if (state.items.length === 0) {
    return `<div class="empty">
        <div class="empty-title">المخزون فاضي</div>
        <p class="empty-text">ابدأ بإضافة الزيوت والكحول والبرطمانات اللي بتشتغل بيها، والتكلفة هتتحسب منها أوتوماتيك.</p>
        <button class="btn btn-primary" type="button" data-add="1">${icon('plus')} أضف أول صنف</button>
      </div>`;
  }
  return `<div class="empty">
      <div class="empty-title">مفيش نتائج</div>
      <p class="empty-text">جرّب كلمة تانية أو اختار نوع مختلف.</p>
    </div>`;
}

function openForm(item) {
  const isEdit = !!item;
  const data = item || { name: '', type: 'زيت', qty: '', unit: 'جرام', unitCost: '', low: '' };

  openSheet({
    title: isEdit ? 'تعديل صنف' : 'صنف جديد',
    submitLabel: isEdit ? 'حفظ التعديل' : 'إضافة الصنف',
    content: `
      <div class="form-grid">
        <label class="field">
          <span class="label">اسم الصنف</span>
          <input name="name" type="text" value="${esc(data.name)}" placeholder="مثال: زيت عطر سوفاج" autocomplete="off">
        </label>
        <div class="two-col">
          <label class="field">
            <span class="label">النوع</span>
            <select name="type">${options(
              ITEM_TYPES.map((t) => ({ value: t, label: t })),
              data.type,
              ''
            )}</select>
          </label>
          <label class="field">
            <span class="label">الوحدة</span>
            <select name="unit">${options(
              UNITS.map((u) => ({ value: u, label: u })),
              data.unit,
              ''
            )}</select>
          </label>
        </div>
        <div class="two-col">
          <label class="field">
            <span class="label">الكمية</span>
            <input name="qty" type="number" inputmode="decimal" step="any" min="0" value="${esc(
              data.qty
            )}" placeholder="0">
          </label>
          <label class="field">
            <span class="label">تكلفة الوحدة</span>
            <input name="unitCost" type="number" inputmode="decimal" step="any" min="0" value="${esc(
              data.unitCost
            )}" placeholder="0">
            <span class="hint">سعر الوحدة الواحدة بالجنيه</span>
          </label>
        </div>
        <label class="field">
          <span class="label">حد التنبيه</span>
          <input name="low" type="number" inputmode="decimal" step="any" min="0" value="${esc(
            data.low
          )}" placeholder="0">
          <span class="hint">لما الكمية توصل للرقم ده أو أقل، الصنف يظهر في «محتاج تشتري».</span>
        </label>
      </div>`,
    async onSubmit(form) {
      clearErrors(form);
      const name = fieldValue(form, 'name', '');
      if (!name) {
        setError(form, 'name', 'اكتب اسم الصنف');
        return false;
      }
      const qty = fieldNum(form, 'qty', 0);
      const unitCost = fieldNum(form, 'unitCost', 0);
      const low = fieldNum(form, 'low', 0);
      if (qty < 0 || unitCost < 0 || low < 0) {
        toast('الأرقام لازم تكون صفر أو أكبر', 'error');
        return false;
      }
      await saveItem({
        id: item ? item.id : '',
        name,
        type: fieldValue(form, 'type', 'زيت'),
        unit: fieldValue(form, 'unit', 'قطعة'),
        qty,
        unitCost,
        low,
      });
      toast(isEdit ? 'تم حفظ التعديل' : 'تمت إضافة الصنف');
      return true;
    },
  });
}

function openItemMenu(item) {
  openMenu(
    item.name,
    [
      { label: 'تعديل', icon: 'edit', onClick: () => openForm(item) },
      {
        label: 'حذف الصنف',
        icon: 'trash',
        danger: true,
        onClick: async () => {
          const ok = await confirmDialog({
            title: 'حذف الصنف؟',
            message: 'التركيبات اللي بتستخدم الصنف ده هتحتاج زيت أو برطمان تاني.',
            confirmLabel: 'احذف',
          });
          if (!ok) return;
          await deleteItem(item.id);
          toast('تم حذف الصنف');
        },
      },
    ],
    `${num(item.qty)} ${item.unit} • ${money(item.unitCost)} / ${item.unit}`
  );
}

export default {
  async render(ctx) {
    const { root, params } = ctx;

    const total = state.items.length;
    const value = calc.stockValue(state.items);
    const lowCount = calc.lowStock(state.items).length;

    root.innerHTML = `
      <div class="screen">
        <div class="section-head" style="margin-top:10px">
          <span class="note">${num(total)} صنف • قيمة المخزون <b class="num">${num(value)} ج.م</b>${
      lowCount ? ` • <span style="color:var(--red)">${num(lowCount)} ناقص</span>` : ''
    }</span>
        </div>

        <button class="btn btn-primary btn-block" type="button" data-add="1">${icon(
          'plus'
        )} إضافة صنف للمخزون</button>

        <div class="spacer-8"></div>

        <div class="search">
          <span class="search-icon">${icon('search')}</span>
          <input type="search" id="stockSearch" placeholder="دوّر على صنف…" value="${esc(
            query
          )}" autocomplete="off" enterkeyhint="search">
        </div>

        <div class="chips" id="stockChips">
          ${['الكل', ...ITEM_TYPES]
            .map(
              (type) =>
                `<button class="chip" type="button" data-type="${esc(type)}" aria-pressed="${
                  typeFilter === type
                }">${esc(type)}</button>`
            )
            .join('')}
        </div>

        <div id="stockList"></div>
      </div>`;

    const screen = root.querySelector('.screen');
    const listEl = screen.querySelector('#stockList');
    const searchEl = screen.querySelector('#stockSearch');
    const chipsEl = screen.querySelector('#stockChips');

    const paint = () => {
      const rows = state.items.filter(matches);
      listEl.innerHTML = rows.length ? `<div class="list">${rows.map(rowHTML).join('')}</div>` : emptyHTML();
    };

    paint();

    searchEl.addEventListener('input', () => {
      query = searchEl.value;
      paint();
    });

    chipsEl.addEventListener('click', (event) => {
      const chip = event.target.closest('[data-type]');
      if (!chip) return;
      typeFilter = chip.dataset.type;
      chipsEl.querySelectorAll('[data-type]').forEach((el) => {
        el.setAttribute('aria-pressed', String(el.dataset.type === typeFilter));
      });
      paint();
    });

    screen.addEventListener('click', (event) => {
      if (event.target.closest('[data-add]')) {
        openForm(null);
        return;
      }
      const row = event.target.closest('[data-item]');
      if (row) {
        const item = state.items.find((entry) => entry.id === row.dataset.item);
        if (item) openItemMenu(item);
      }
    });

    if (params && params.new) {
      clearNewParam();
      openForm(null);
    }
  },
};
