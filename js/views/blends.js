import { state, saveBlend, deleteBlend } from '../store.js';
import * as calc from '../calc.js';
import { takePendingBlend } from '../pending.js';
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
  pctHTML,
  CURRENCY,
} from '../util.js';

function clearNewParam() {
  if (location.hash.includes('new=1')) {
    history.replaceState(null, '', `${location.pathname}${location.search}#/blends`);
  }
}

function itemsOfType(type) {
  return state.items.filter((item) => item.type === type);
}

function selectOptions(type, selected) {
  return options(
    itemsOfType(type).map((item) => ({
      value: item.id,
      label: `${item.name} — ${money(item.unitCost)} / ${item.unit}`,
    })),
    selected,
    '— مفيش —'
  );
}

function readFormBlend(form) {
  return {
    bottleMl: fieldNum(form, 'bottleMl', 0),
    oilPct: fieldNum(form, 'oilPct', 0),
    oilItemId: fieldValue(form, 'oilItemId', ''),
    oilPricePerKg: fieldNum(form, 'oilPricePerKg', 0),
    alcoholItemId: fieldValue(form, 'alcoholItemId', ''),
    bottleItemId: fieldValue(form, 'bottleItemId', ''),
    boxItemId: fieldValue(form, 'boxItemId', ''),
    stickerItemId: fieldValue(form, 'stickerItemId', ''),
    price: fieldNum(form, 'price', 0),
  };
}

function previewHTML(blend) {
  const map = calc.itemsMap(state.items);
  const res = calc.blendProfit(blend, map);
  const margin = Math.max(0, Math.min(100, res.margin));
  const row = (label, value) =>
    `<div class="kv-row"><span>${esc(label)}</span><b class="num">${num(value)} ${CURRENCY}</b></div>`;

  return `
    <div class="note" style="margin-bottom:8px">التكلفة محسوبة من المخزون</div>
    <div class="kv">
      ${row('الزيت', res.detail.oil)}
      ${row('الكحول', res.detail.alcohol)}
      ${row('البرطمان', res.detail.bottle)}
      ${row('التغليف', res.detail.pack)}
      <div class="kv-row is-total"><span>إجمالي التكلفة</span><b class="num">${num(res.cost)} ${CURRENCY}</b></div>
      <div class="kv-row"><span>الربح للزجاجة</span><b class="num" style="color:${
        res.profit >= 0 ? 'var(--green)' : 'var(--red)'
      }">${num(res.profit)} ${CURRENCY}</b></div>
      <div class="kv-row"><span>هامش الربح</span><b>${pctHTML(res.margin)}</b></div>
    </div>
    <div class="meter"><span style="width:${margin}%"></span></div>
    ${
      res.detail.warnings.length
        ? `<div class="note" style="color:var(--amber);margin-top:8px">${esc(
            res.detail.warnings.join(' • ')
          )}</div>`
        : ''
    }`;
}

function openForm(blend, prefill) {
  const isEdit = !!blend;
  const base =
    blend ||
    {
      name: (prefill && prefill.name) || '',
      bottleMl: 50,
      oilPct: 25,
      oilItemId: '',
      oilPricePerKg: (prefill && prefill.oilPricePerKg) || '',
      alcoholItemId: '',
      bottleItemId: '',
      boxItemId: '',
      stickerItemId: '',
      price: '',
      notes: (prefill && prefill.notes) || '',
    };

  openSheet({
    title: isEdit ? 'تعديل تركيبة' : 'تركيبة جديدة',
    submitLabel: isEdit ? 'حفظ التعديل' : 'إضافة التركيبة',
    content: `
      <div class="form-grid">
        <label class="field">
          <span class="label">اسم التركيبة</span>
          <input name="name" type="text" value="${esc(base.name)}" placeholder="مثال: سوفاج" autocomplete="off">
        </label>

        <div class="two-col">
          <label class="field">
            <span class="label">حجم البرطمان (مل)</span>
            <input name="bottleMl" type="number" inputmode="decimal" step="any" min="1" value="${esc(
              base.bottleMl
            )}">
          </label>
          <label class="field">
            <span class="label">نسبة الزيت %</span>
            <input name="oilPct" type="number" inputmode="decimal" step="any" min="0" max="100" value="${esc(
              base.oilPct
            )}">
          </label>
        </div>

        <label class="field">
          <span class="label">الزيت من المخزون</span>
          <select name="oilItemId">${selectOptions('زيت', base.oilItemId)}</select>
          <span class="hint">لو الزيت مش مسجل في المخزون، سيب الخانة دي فاضية واكتب سعر الكيلو تحت.</span>
        </label>

        <label class="field">
          <span class="label">سعر الزيت للكيلو (ج.م)</span>
          <input name="oilPricePerKg" type="number" inputmode="decimal" step="any" min="0" value="${esc(
            base.oilPricePerKg
          )}" placeholder="مثال: 4100">
        </label>

        <label class="field">
          <span class="label">الكحول من المخزون</span>
          <select name="alcoholItemId">${selectOptions('كحول', base.alcoholItemId)}</select>
        </label>

        <label class="field">
          <span class="label">البرطمان من المخزون</span>
          <select name="bottleItemId">${selectOptions('برطمان', base.bottleItemId)}</select>
        </label>

        <div class="two-col">
          <label class="field">
            <span class="label">علبة</span>
            <select name="boxItemId">${selectOptions('علبة', base.boxItemId)}</select>
          </label>
          <label class="field">
            <span class="label">استيكر</span>
            <select name="stickerItemId">${selectOptions('استيكر', base.stickerItemId)}</select>
          </label>
        </div>

        <label class="field">
          <span class="label">سعر البيع للزجاجة (ج.م)</span>
          <input name="price" type="number" inputmode="decimal" step="any" min="0" value="${esc(
            base.price
          )}" placeholder="0">
        </label>

        <label class="field">
          <span class="label">ملاحظات</span>
          <textarea name="notes" placeholder="مثال: للاستخدام اليومي، ثبات عالي">${esc(base.notes || '')}</textarea>
        </label>

        <div class="note-card" id="costPreview"></div>
      </div>`,
    onMount(form) {
      const preview = form.querySelector('#costPreview');
      const paint = () => {
        preview.innerHTML = previewHTML(readFormBlend(form));
      };
      paint();
      form.addEventListener('input', paint);
      form.addEventListener('change', paint);
    },
    async onSubmit(form) {
      clearErrors(form);
      const name = fieldValue(form, 'name', '');
      if (!name) {
        setError(form, 'name', 'اكتب اسم التركيبة');
        return false;
      }
      const blendData = readFormBlend(form);
      if (!(blendData.bottleMl > 0)) {
        setError(form, 'bottleMl', 'اكتب حجم البرطمان');
        return false;
      }
      if (blendData.oilPct < 0 || blendData.oilPct > 100) {
        setError(form, 'oilPct', 'النسبة لازم تكون بين 0 و 100');
        return false;
      }
      if (blendData.price < 0) {
        toast('السعر لازم يكون صفر أو أكبر', 'error');
        return false;
      }

      await saveBlend({
        id: blend ? blend.id : '',
        name,
        notes: fieldValue(form, 'notes', ''),
        source: blend ? blend.source : (prefill && prefill.source) || null,
        ...blendData,
      });
      toast(isEdit ? 'تم حفظ التعديل' : 'تمت إضافة التركيبة');
      return true;
    },
  });
}

function cardHTML(blend) {
  const map = calc.itemsMap(state.items);
  const res = calc.blendProfit(blend, map);
  const margin = Math.max(0, Math.min(100, res.margin));
  return `
    <button class="card blend-card" type="button" data-blend="${esc(blend.id)}">
      <div class="blend-top">
        <div style="flex:1 1 auto;min-width:0">
          <div class="blend-name">${esc(blend.name)}</div>
          <div class="blend-spec">${num(blend.bottleMl)} مل • ${pctHTML(blend.oilPct)} زيت • ${num(
    res.detail.oilMl
  )} مل زيت</div>
        </div>
        <div class="row-chev">${icon('chevron')}</div>
      </div>
      <div class="blend-figs">
        <div class="fig">
          <div class="fig-label">التكلفة</div>
          <div class="fig-value num">${num(res.cost)}</div>
        </div>
        <div class="fig">
          <div class="fig-label">سعر البيع</div>
          <div class="fig-value num">${num(res.price)}</div>
        </div>
        <div class="fig">
          <div class="fig-label">الربح</div>
          <div class="fig-value num ${res.profit >= 0 ? 'is-profit' : 'is-loss'}">${num(res.profit)}</div>
        </div>
      </div>
      <div class="meter"><span style="width:${margin}%"></span></div>
      <div class="note" style="margin-top:7px">هامش الربح ${pctHTML(res.margin)}${
    res.detail.warnings.length ? ` • ${esc(res.detail.warnings[0])}` : ''
  }</div>
    </button>`;
}

export default {
  async render(ctx) {
    const { root, params } = ctx;

    const blends = state.blends;
    const avgMargin = blends.length
      ? blends.reduce((sum, blend) => {
          const res = calc.blendProfit(blend, calc.itemsMap(state.items));
          return sum + res.margin;
        }, 0) / blends.length
      : 0;

    root.innerHTML = `
      <div class="screen">
        <div class="section-head" style="margin-top:10px">
          <span class="note">${num(blends.length)} تركيبة${
      blends.length ? ` • متوسط الهامش <b>${pctHTML(avgMargin)}</b>` : ''
    }</span>
        </div>

        <button class="btn btn-primary btn-block" type="button" data-add="1">${icon(
          'plus'
        )} إضافة تركيبة</button>

        <div class="spacer-8"></div>

        ${
          blends.length
            ? `<div class="stack">${blends.map(cardHTML).join('')}</div>`
            : `<div class="empty">
                <div class="empty-title">مفيش تركيبات لسه</div>
                <p class="empty-text">سجّل تركيبة كل عطر: حجم البرطمان ونسبة الزيت، والتكلفة والربح هيتحسبوا من المخزون.</p>
                <button class="btn btn-primary" type="button" data-add="1">${icon('plus')} أضف تركيبة</button>
              </div>`
        }
      </div>`;

    const screen = root.querySelector('.screen');

    screen.addEventListener('click', (event) => {
      if (event.target.closest('[data-add]')) {
        openForm(null);
        return;
      }
      const card = event.target.closest('[data-blend]');
      if (card) {
        const blend = state.blends.find((entry) => entry.id === card.dataset.blend);
        if (!blend) return;
        const res = calc.blendProfit(blend, calc.itemsMap(state.items));
        openMenu(
          blend.name,
          [
            { label: 'تعديل', icon: 'edit', onClick: () => openForm(blend) },
            {
              label: 'حذف التركيبة',
              icon: 'trash',
              danger: true,
              onClick: async () => {
                const ok = await confirmDialog({
                  title: 'حذف التركيبة؟',
                  message: 'الأوردرات القديمة هتفضل محتفظة باسم التركيبة.',
                  confirmLabel: 'احذف',
                });
                if (!ok) return;
                await deleteBlend(blend.id);
                toast('تم حذف التركيبة');
              },
            },
          ],
          `التكلفة ${money(res.cost)} • البيع ${money(res.price)} • الربح ${money(res.profit)}`
        );
      }
    });

    const pending = takePendingBlend();
    if (pending) {
      clearNewParam();
      openForm(null, pending);
      return;
    }
    if (params && params.new) {
      clearNewParam();
      openForm(null);
    }
  },
};
