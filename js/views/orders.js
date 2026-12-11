import { state, saveOrder, deleteOrder, setOrderPaid, ensureCustomer } from '../store.js';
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
  parseNum,
  setError,
  clearErrors,
  options,
  todayISO,
  fmtDate,
  CURRENCY,
} from '../util.js';

const CUSTOM = '__custom';

function clearQueryParams() {
  if (location.hash.includes('?')) {
    history.replaceState(null, '', `${location.pathname}${location.search}#/orders`);
  }
}

function defaultLine() {
  return { blendId: '', name: '', qty: 1, price: 0 };
}

function blendOptions(selected) {
  return (
    options(
      state.blends.map((blend) => ({
        value: blend.id,
        label: `${blend.name} — ${money(blend.price)}`,
      })),
      selected,
      '— اختر تركيبة —'
    ) + `<option value="${CUSTOM}"${selected === CUSTOM ? ' selected' : ''}>أخرى (اكتب الاسم)</option>`
  );
}

function lineHTML(line, index) {
  const isCustom = line.blendId === CUSTOM;
  const total = (Number(line.qty) || 0) * (Number(line.price) || 0);
  return `
    <div class="line-row" data-i="${index}">
      <div class="line-top">
        <select data-k="blendId" aria-label="التركيبة">${blendOptions(line.blendId)}</select>
        <button class="icon-btn" type="button" data-remove="${index}" aria-label="حذف السطر">${icon(
    'trash'
  )}</button>
      </div>
      ${
        isCustom
          ? `<input data-k="name" type="text" placeholder="اسم الصنف" value="${esc(
              line.name
            )}" autocomplete="off">`
          : ''
      }
      <div class="line-grid">
        <label class="mini">
          <span>الكمية</span>
          <input data-k="qty" type="number" inputmode="decimal" step="any" min="0" value="${esc(
            line.qty
          )}">
        </label>
        <label class="mini">
          <span>السعر للواحد</span>
          <input data-k="price" type="number" inputmode="decimal" step="any" min="0" value="${esc(
            line.price
          )}">
        </label>
      </div>
      <div class="line-total">إجمالي السطر <b class="num">${num(total)} ${CURRENCY}</b></div>
    </div>`;
}

function openForm(order) {
  const isEdit = !!order;
  const lines = order && order.lines.length ? order.lines.map((line) => ({ ...line })) : [defaultLine()];
  const customerId = order ? order.customerId || '' : '';
  const isNewCustomer = !customerId;

  openSheet({
    title: isEdit ? 'تعديل أوردر' : 'أوردر جديد',
    submitLabel: isEdit ? 'حفظ التعديل' : 'حفظ الأوردر',
    content: `
      <div class="form-grid">
        <label class="field">
          <span class="label">العميل</span>
          <select name="customerId">${options(
            state.customers.map((c) => ({ value: c.id, label: c.name })),
            customerId,
            '— عميل جديد —'
          )}</select>
        </label>

        <div id="newCustomerBox" ${isNewCustomer ? '' : 'hidden'}>
          <div class="two-col">
            <label class="field">
              <span class="label">اسم العميل</span>
              <input name="customerName" type="text" value="${esc(
                order ? order.customerName : ''
              )}" autocomplete="off" placeholder="الاسم">
            </label>
            <label class="field">
              <span class="label">التليفون</span>
              <input name="customerPhone" type="tel" inputmode="tel" value="${esc(
                order ? order.customerPhone || '' : ''
              )}" placeholder="اختياري">
            </label>
          </div>
        </div>

        <label class="field">
          <span class="label">التاريخ</span>
          <input name="date" type="date" value="${esc(order ? order.date : todayISO())}">
        </label>

        <div>
          <div class="section-head" style="margin-bottom:8px">
            <span class="section-title" style="font-size:13.5px">الأصناف</span>
          </div>
          <div class="lines" id="linesBox"></div>
          <button class="btn btn-quiet btn-block btn-sm" type="button" id="addLine" style="margin-top:10px">${icon(
            'plus'
          )} إضافة سطر</button>
        </div>

        <label class="field">
          <span class="label">خصم (ج.م)</span>
          <input name="discount" type="number" inputmode="decimal" step="any" min="0" value="${esc(
            order ? order.discount : ''
          )}" placeholder="0">
        </label>

        <div class="inline-toggle">
          <span class="label">مدفوع</span>
          <span class="switch">
            <input type="checkbox" name="paid" ${order && order.paid ? 'checked' : ''} aria-label="مدفوع">
            <span class="track"></span>
          </span>
        </div>

        <label class="field">
          <span class="label">ملاحظات</span>
          <textarea name="note" placeholder="مثال: استلام يوم الخميس">${esc(
            order ? order.note || '' : ''
          )}</textarea>
        </label>

        <div class="total-bar">
          <span class="label">الإجمالي</span>
          <span class="value num" id="orderTotal">0 ${CURRENCY}</span>
        </div>
      </div>`,
    onMount(form) {
      const box = form.querySelector('#linesBox');
      const totalEl = form.querySelector('#orderTotal');
      const newBox = form.querySelector('#newCustomerBox');
      const customerSelect = form.elements.customerId;

      const syncFromDom = () => {
        box.querySelectorAll('.line-row').forEach((row) => {
          const index = Number(row.dataset.i);
          if (!lines[index]) return;
          row.querySelectorAll('[data-k]').forEach((input) => {
            const key = input.dataset.k;
            if (key === 'qty' || key === 'price') lines[index][key] = parseNum(input.value);
            else lines[index][key] = input.value;
          });
        });
      };

      const subtotal = () =>
        lines.reduce((sum, line) => sum + (Number(line.qty) || 0) * (Number(line.price) || 0), 0);

      const paintTotal = () => {
        const discount = fieldNum(form, 'discount', 0);
        const total = Math.max(0, subtotal() - discount);
        totalEl.textContent = `${num(calc.round2(total))} ${CURRENCY}`;
      };

      const paintLines = () => {
        box.innerHTML = lines.map((line, index) => lineHTML(line, index)).join('');
        paintTotal();
      };

      paintLines();

      box.addEventListener('input', (event) => {
        syncFromDom();
        paintTotal();
        const row = event.target.closest('.line-row');
        if (!row) return;
        const index = Number(row.dataset.i);
        const cell = row.querySelector('.line-total b');
        if (cell && lines[index]) {
          const lineSum = (Number(lines[index].qty) || 0) * (Number(lines[index].price) || 0);
          cell.textContent = `${num(calc.round2(lineSum))} ${CURRENCY}`;
        }
      });

      box.addEventListener('change', (event) => {
        const select = event.target.closest('select[data-k="blendId"]');
        if (!select) return;
        syncFromDom();
        const index = Number(select.closest('.line-row').dataset.i);
        const value = select.value;
        if (!lines[index]) return;
        if (value === CUSTOM) {
          lines[index].blendId = CUSTOM;
          lines[index].name = lines[index].name || '';
        } else if (value) {
          const blend = state.blends.find((entry) => entry.id === value);
          lines[index].blendId = value;
          if (blend) {
            lines[index].name = blend.name;
            lines[index].price = blend.price;
          }
        } else {
          lines[index].blendId = '';
        }
        paintLines();
      });

      box.addEventListener('click', (event) => {
        const btn = event.target.closest('[data-remove]');
        if (!btn) return;
        syncFromDom();
        lines.splice(Number(btn.dataset.remove), 1);
        if (!lines.length) lines.push(defaultLine());
        paintLines();
      });

      form.querySelector('#addLine').addEventListener('click', () => {
        syncFromDom();
        lines.push(defaultLine());
        paintLines();
        const last = box.querySelector(`.line-row[data-i="${lines.length - 1}"] select`);
        if (last) last.focus();
      });

      form.elements.discount.addEventListener('input', paintTotal);

      customerSelect.addEventListener('change', () => {
        newBox.hidden = !!customerSelect.value;
      });

      if (!isNewCustomer) newBox.hidden = true;
    },
    async onSubmit(form) {
      clearErrors(form);

      const validLines = lines.filter(
        (line) => (line.name && line.name.trim()) || (line.blendId && line.blendId !== CUSTOM)
      );
      if (!validLines.length) {
        toast('ضيف صنف واحد على الأقل', 'error');
        return false;
      }
      const badLine = validLines.find((line) => !(Number(line.qty) > 0));
      if (badLine) {
        toast('كل سطر لازم تكون كميته أكبر من صفر', 'error');
        return false;
      }

      const selectedCustomerId = fieldValue(form, 'customerId', '');
      let customerId = selectedCustomerId;
      let customerName = '';
      let customerPhone = '';

      if (selectedCustomerId) {
        const customer = state.customers.find((c) => c.id === selectedCustomerId);
        if (customer) {
          customerName = customer.name;
          customerPhone = customer.phone;
        }
      } else {
        customerName = fieldValue(form, 'customerName', '');
        customerPhone = fieldValue(form, 'customerPhone', '');
        if (!customerName) {
          setError(form, 'customerName', 'اكتب اسم العميل');
          return false;
        }
        const customer = await ensureCustomer(customerName, customerPhone);
        customerId = customer.id;
        customerName = customer.name;
        customerPhone = customer.phone;
      }

      const date = fieldValue(form, 'date', todayISO());
      const discount = fieldNum(form, 'discount', 0);
      if (discount < 0) {
        toast('الخصم لازم يكون صفر أو أكبر', 'error');
        return false;
      }

      const paidInput = form.elements.paid;

      await saveOrder({
        id: order ? order.id : '',
        number: order ? order.number : 0,
        customerId,
        customerName,
        customerPhone,
        date,
        lines: validLines.map((line) => ({
          blendId: line.blendId === CUSTOM ? '' : line.blendId,
          name: (line.name || '').trim() || 'صنف',
          qty: Number(line.qty) || 0,
          price: Number(line.price) || 0,
        })),
        discount,
        paid: paidInput ? !!paidInput.checked : false,
        note: fieldValue(form, 'note', ''),
      });

      toast(isEdit ? 'تم حفظ التعديل' : 'تم حفظ الأوردر');
      return true;
    },
  });
}

function rowHTML(order) {
  const total = calc.orderTotal(order);
  return `
    <button class="row" type="button" data-order="${esc(order.id)}">
      <div class="row-thumb is-num${order.paid ? '' : ' is-alt'}">${esc(String(order.number || ''))}</div>
      <div class="row-main">
        <div class="row-title">${esc(order.customerName || 'عميل')}</div>
        <div class="row-sub">${esc(fmtDate(order.date))} • ${num(calc.orderQty(order))} زجاجة</div>
      </div>
      <div class="row-end">
        <div class="row-amount">${num(total)}<span class="cur">ج.م</span></div>
        <span class="badge ${order.paid ? 'badge-paid' : 'badge-unpaid'}">${
    order.paid ? 'مدفوع' : 'غير مدفوع'
  }</span>
      </div>
    </button>`;
}

function openOrderMenu(order, go) {
  const total = calc.orderTotal(order);
  openMenu(
    `أوردر #${order.number}`,
    [
      {
        label: 'فتح الفاتورة',
        icon: 'print',
        sub: 'طباعة أو حفظ PDF',
        onClick: () => go('invoice', { id: order.id }),
      },
      { label: 'تعديل', icon: 'edit', onClick: () => openForm(order) },
      {
        label: order.paid ? 'تحديد كغير مدفوع' : 'تحديد كمدفوع',
        icon: 'check',
        onClick: async () => {
          await setOrderPaid(order.id, !order.paid);
          toast(order.paid ? 'اتحول لغير مدفوع' : 'اتسجل كمدفوع');
        },
      },
      {
        label: 'حذف الأوردر',
        icon: 'trash',
        danger: true,
        onClick: async () => {
          const ok = await confirmDialog({
            title: 'حذف الأوردر؟',
            message: 'الأوردر هيتشال من الحسابات نهائي.',
            confirmLabel: 'احذف',
          });
          if (!ok) return;
          await deleteOrder(order.id);
          toast('تم حذف الأوردر');
        },
      },
    ],
    `${order.customerName || 'عميل'} • ${fmtDate(order.date)} • ${money(total)}`
  );
}

export default {
  async render(ctx) {
    const { root, params, go } = ctx;
    const customerId = params && params.customer ? params.customer : '';
    const customer = customerId ? state.customers.find((c) => c.id === customerId) : null;

    let orders = calc.sortOrdersDesc(state.orders);
    if (customer) orders = orders.filter((order) => order.customerId === customer.id);

    const unpaid = calc.unpaidTotal(orders);
    const paidSum = calc.round2(
      orders.filter((o) => o.paid).reduce((sum, order) => sum + calc.orderTotal(order), 0)
    );

    root.innerHTML = `
      <div class="screen">
        <div class="section-head" style="margin-top:10px">
          <span class="note">${num(orders.length)} أوردر • <b class="num">${num(paidSum)}</b> محصّل • <b class="num">${num(
      unpaid.total
    )}</b> مستحق</span>
        </div>

        ${
          customer
            ? `<div class="banner" style="margin-bottom:12px;margin-top:0">
                <div class="banner-text">أوردرات ${esc(customer.name)}</div>
                <button class="btn btn-ghost btn-sm" type="button" data-clear="1">إظهار الكل</button>
              </div>`
            : ''
        }

        <button class="btn btn-primary btn-block" type="button" data-add="1">${icon('plus')} أوردر جديد</button>

        <div class="spacer-8"></div>

        ${
          orders.length
            ? `<div class="list">${orders.map(rowHTML).join('')}</div>`
            : `<div class="empty">
                <div class="empty-title">${customer ? 'العميل ده ملوش أوردرات' : 'مفيش أوردرات لسه'}</div>
                <p class="empty-text">كل أوردر بتسجله بيطلع له فاتورة جاهزة للطباعة أو الحفظ PDF.</p>
                <button class="btn btn-primary" type="button" data-add="1">${icon('plus')} أضف أوردر</button>
              </div>`
        }
      </div>`;

    const screen = root.querySelector('.screen');

    screen.addEventListener('click', (event) => {
      if (event.target.closest('[data-clear]')) {
        go('orders');
        return;
      }
      if (event.target.closest('[data-add]')) {
        openForm(null);
        return;
      }
      const row = event.target.closest('[data-order]');
      if (row) {
        const order = state.orders.find((entry) => entry.id === row.dataset.order);
        if (order) openOrderMenu(order, go);
      }
    });

    if (params && params.edit) {
      const target = state.orders.find((entry) => entry.id === params.edit);
      clearQueryParams();
      if (target) openForm(target);
      return;
    }
    if (params && params.new) {
      clearQueryParams();
      openForm(null);
      return;
    }
    if (params && params.customer && !customer) {
      clearQueryParams();
    }
  },
};
