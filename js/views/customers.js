import { state, saveCustomer, deleteCustomer } from '../store.js';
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
  setError,
  clearErrors,
} from '../util.js';

function openForm(customer) {
  const isEdit = !!customer;
  const data = customer || { name: '', phone: '', notes: '' };

  openSheet({
    title: isEdit ? 'تعديل عميل' : 'عميل جديد',
    submitLabel: isEdit ? 'حفظ التعديل' : 'إضافة العميل',
    content: `
      <div class="form-grid">
        <label class="field">
          <span class="label">اسم العميل</span>
          <input name="name" type="text" value="${esc(data.name)}" autocomplete="off" placeholder="الاسم">
        </label>
        <label class="field">
          <span class="label">رقم التليفون</span>
          <input name="phone" type="tel" inputmode="tel" value="${esc(data.phone)}" placeholder="01xxxxxxxxx">
        </label>
        <label class="field">
          <span class="label">ملاحظات</span>
          <textarea name="notes" placeholder="مثال: بيحب العطور الشرقية">${esc(data.notes || '')}</textarea>
        </label>
      </div>`,
    async onSubmit(form) {
      clearErrors(form);
      const name = fieldValue(form, 'name', '');
      if (!name) {
        setError(form, 'name', 'اكتب اسم العميل');
        return false;
      }
      await saveCustomer({
        id: customer ? customer.id : '',
        name,
        phone: fieldValue(form, 'phone', ''),
        notes: fieldValue(form, 'notes', ''),
      });
      toast(isEdit ? 'تم حفظ التعديل' : 'تمت إضافة العميل');
      return true;
    },
  });
}

function rowHTML(customer) {
  const stats = calc.customerStats(state.orders, customer.id);
  return `
    <button class="row" type="button" data-customer="${esc(customer.id)}">
      <div class="row-thumb is-alt">${esc(String(customer.name || '؟').slice(0, 1))}</div>
      <div class="row-main">
        <div class="row-title">${esc(customer.name)}</div>
        <div class="row-sub">${esc(customer.phone || 'من غير رقم')} • ${num(stats.count)} أوردر</div>
      </div>
      <div class="row-end">
        <div class="row-amount">${num(stats.total)}<span class="cur">ج.م</span></div>
        ${stats.unpaid > 0 ? `<span class="badge badge-unpaid">عليه ${num(stats.unpaid)}</span>` : ''}
      </div>
    </button>`;
}

export default {
  async render(ctx) {
    const { root, go } = ctx;
    const customers = [...state.customers].sort((a, b) => {
      const sa = calc.customerStats(state.orders, a.id).total;
      const sb = calc.customerStats(state.orders, b.id).total;
      return sb - sa;
    });

    const totalSpent = calc.round2(
      customers.reduce((sum, customer) => sum + calc.customerStats(state.orders, customer.id).total, 0)
    );

    root.innerHTML = `
      <div class="screen">
        <div class="section-head" style="margin-top:10px">
          <span class="note">${num(customers.length)} عميل • إجمالي المبيعات <b class="num">${num(
      totalSpent
    )} ج.م</b></span>
        </div>

        <button class="btn btn-primary btn-block" type="button" data-add="1">${icon(
          'plus'
        )} إضافة عميل</button>

        <div class="spacer-8"></div>

        ${
          customers.length
            ? `<div class="list">${customers.map(rowHTML).join('')}</div>`
            : `<div class="empty">
                <div class="empty-title">مفيش عملاء لسه</div>
                <p class="empty-text">لما تضيف عميل هتشوف عدد أوردراته وإجمالي اللي دفعه.</p>
                <button class="btn btn-primary" type="button" data-add="1">${icon('plus')} أضف عميل</button>
              </div>`
        }
      </div>`;

    const screen = root.querySelector('.screen');

    screen.addEventListener('click', (event) => {
      if (event.target.closest('[data-add]')) {
        openForm(null);
        return;
      }
      const row = event.target.closest('[data-customer]');
      if (!row) return;
      const customer = state.customers.find((entry) => entry.id === row.dataset.customer);
      if (!customer) return;
      const stats = calc.customerStats(state.orders, customer.id);
      openMenu(
        customer.name,
        [
          {
            label: 'أوردراته',
            icon: 'receipt',
            sub: `${num(stats.count)} أوردر`,
            onClick: () => go('orders', { customer: customer.id }),
          },
          { label: 'تعديل', icon: 'edit', onClick: () => openForm(customer) },
          {
            label: 'حذف العميل',
            icon: 'trash',
            danger: true,
            onClick: async () => {
              const ok = await confirmDialog({
                title: 'حذف العميل؟',
                message: 'الأوردرات القديمة هتفضل موجودة باسمه.',
                confirmLabel: 'احذف',
              });
              if (!ok) return;
              await deleteCustomer(customer.id);
              toast('تم حذف العميل');
            },
          },
        ],
        `${customer.phone || 'من غير رقم'} • إجمالي ${money(stats.total)}`
      );
    });
  },
};
